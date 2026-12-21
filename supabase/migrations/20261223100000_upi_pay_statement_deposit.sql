-- UPI pay link on rent reminders, and deposit receipts / settlement slips.
-- 1. pg_buildings.upi_id / upi_payee_name: where tenants pay this PG's rent.
-- 2. monthly_invoices.pay_token: unguessable id for the public pay page (/pay/<token>).
-- 3. security_deposits: received date, itemised deductions and the amount actually refunded.
-- Additive only: existing apps keep working (rpc_mark_security_refunded is unchanged).

alter table public.pg_buildings add column if not exists upi_id text;
alter table public.pg_buildings add column if not exists upi_payee_name text;
alter table public.pg_buildings drop constraint if exists pg_buildings_upi_id_format;
alter table public.pg_buildings add constraint pg_buildings_upi_id_format
  check (upi_id is null or upi_id ~ '^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9]{1,63}$');
alter table public.pg_buildings drop constraint if exists pg_buildings_upi_payee_len;
alter table public.pg_buildings add constraint pg_buildings_upi_payee_len
  check (upi_payee_name is null or char_length(upi_payee_name) between 1 and 80);

-- Each existing bill gets its own random token (volatile default is evaluated per row).
alter table public.monthly_invoices add column if not exists pay_token uuid not null default gen_random_uuid();
create unique index if not exists monthly_invoices_pay_token_uq on public.monthly_invoices (pay_token);

alter table public.security_deposits add column if not exists received_on date;
alter table public.security_deposits add column if not exists deductions jsonb not null default '[]'::jsonb;
alter table public.security_deposits add column if not exists refund_amount numeric(12, 2);
alter table public.security_deposits add column if not exists refund_mode text;
alter table public.security_deposits add column if not exists settlement_note text;
alter table public.security_deposits drop constraint if exists security_deposits_refund_mode_chk;
alter table public.security_deposits add constraint security_deposits_refund_mode_chk
  check (refund_mode is null or refund_mode in ('upi', 'cash', 'bank'));
alter table public.security_deposits drop constraint if exists security_deposits_refund_amount_chk;
alter table public.security_deposits add constraint security_deposits_refund_amount_chk
  check (refund_amount is null or (refund_amount >= 0 and refund_amount <= amount));

-- Deposits created before this migration: received on the tenant's join date.
update public.security_deposits d
set received_on = t.join_date
from public.tenants t
where d.tenant_id = t.id and d.received_on is null;

/**
 * Settle a refund-due deposit: itemised deductions (label + amount), the refund mode and a note.
 * Refund = deposit − deductions. Owner only, like rpc_mark_security_refunded.
 */
create or replace function public.rpc_settle_security_deposit(
  p_deposit_id uuid,
  p_deductions jsonb default '[]'::jsonb,
  p_refund_mode text default null,
  p_note text default null
)
returns public.security_deposits
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  v_dep public.security_deposits%rowtype;
  v_item jsonb;
  v_clean jsonb := '[]'::jsonb;
  v_label text;
  v_amount numeric;
  v_total numeric := 0;
begin
  select * into v_dep
  from public.security_deposits
  where id = p_deposit_id and owner_id = uid
  for update;

  if not found then
    raise exception 'Security deposit not found';
  end if;
  if v_dep.status <> 'refund_due' then
    raise exception 'Only refund-due deposits can be settled';
  end if;
  if p_refund_mode is not null and p_refund_mode not in ('upi', 'cash', 'bank') then
    raise exception 'Refund mode must be UPI, cash or bank';
  end if;
  if p_deductions is null or jsonb_typeof(p_deductions) <> 'array' then
    p_deductions := '[]'::jsonb;
  end if;
  if jsonb_array_length(p_deductions) > 20 then
    raise exception 'At most 20 deductions';
  end if;

  for v_item in select * from jsonb_array_elements(p_deductions) loop
    v_label := left(btrim(coalesce(v_item ->> 'label', '')), 80);
    begin
      v_amount := round((v_item ->> 'amount')::numeric, 2);
    exception when others then
      raise exception 'Each deduction needs an amount';
    end;
    if v_label = '' then
      raise exception 'Each deduction needs a reason';
    end if;
    if v_amount is null or v_amount <= 0 then
      raise exception 'Deduction amounts must be more than zero';
    end if;
    v_total := v_total + v_amount;
    v_clean := v_clean || jsonb_build_array(jsonb_build_object('label', v_label, 'amount', v_amount));
  end loop;

  if v_total > v_dep.amount then
    raise exception 'Deductions cannot be more than the deposit';
  end if;

  update public.security_deposits
  set status = 'refunded',
      refunded_at = now(),
      deductions = v_clean,
      refund_amount = v_dep.amount - v_total,
      refund_mode = p_refund_mode,
      settlement_note = nullif(left(btrim(coalesce(p_note, '')), 300), ''),
      updated_at = now()
  where id = v_dep.id
  returning * into v_dep;

  return v_dep;
end;
$$;

revoke execute on function public.rpc_settle_security_deposit(uuid, jsonb, text, text) from public, anon;
grant execute on function public.rpc_settle_security_deposit(uuid, jsonb, text, text) to authenticated;

/**
 * Public pay page data for one bill, by its unguessable token. Returns only what the tenant needs
 * to pay: PG name, UPI details, first name, month and the balance. Nothing when the token is unknown.
 */
create or replace function public.rpc_pay_page(p_token uuid)
returns table (
  building_name text,
  upi_id text,
  upi_payee_name text,
  tenant_first_name text,
  billing_period date,
  bill_amount numeric,
  balance_due numeric,
  status text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    b.name,
    b.upi_id,
    coalesce(b.upi_payee_name, b.name),
    split_part(btrim(t.full_name), ' ', 1),
    i.billing_period,
    i.amount,
    case when i.status = 'paid' then 0 else greatest(i.amount - coalesce(i.amount_paid, 0), 0) end,
    i.status::text
  from public.monthly_invoices i
  join public.pg_buildings b on b.id = i.building_id
  join public.tenants t on t.id = i.tenant_id
  where i.pay_token = p_token
  limit 1;
$$;

revoke execute on function public.rpc_pay_page(uuid) from public;
grant execute on function public.rpc_pay_page(uuid) to anon, authenticated;
