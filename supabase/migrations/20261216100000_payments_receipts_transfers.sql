-- Partial payments with numbered receipts, bed transfers and move-out notices.
--
-- Backward compatible with deployed web/Android clients:
--   * monthly_invoices.status stays 'pending' | 'paid' (a part-paid bill is still 'pending');
--   * rpc_mark_invoice_paid keeps its signature and now records a payment for the balance;
--   * only new tables, new RPCs and defaulted columns.

-- ---------------------------------------------------------------------------
-- 1. Payments ledger
-- ---------------------------------------------------------------------------

alter table public.monthly_invoices
  add column if not exists amount_paid numeric(12, 2) not null default 0;

alter table public.monthly_invoices drop constraint if exists invoices_amount_paid_range;
alter table public.monthly_invoices add constraint invoices_amount_paid_range check (amount_paid >= 0);

-- Per-property receipt numbers: 1, 2, 3 … (shown as e.g. "Receipt #0007").
alter table public.pg_buildings
  add column if not exists receipt_counter integer not null default 0;

create table if not exists public.invoice_payments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  building_id uuid not null references public.pg_buildings (id) on delete cascade,
  invoice_id uuid not null references public.monthly_invoices (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  amount numeric(12, 2) not null,
  payment_mode text not null,
  paid_on date not null default ((now() at time zone 'Asia/Kolkata')::date),
  note text not null default '',
  receipt_no integer not null,
  created_at timestamptz not null default now(),
  constraint invoice_payments_amount check (amount > 0),
  constraint invoice_payments_mode check (payment_mode in ('upi', 'bank', 'cash')),
  constraint invoice_payments_note_len check (char_length(note) <= 120),
  constraint invoice_payments_receipt_unique unique (building_id, receipt_no)
);

create index if not exists invoice_payments_invoice_idx on public.invoice_payments (invoice_id, created_at);
create index if not exists invoice_payments_tenant_idx on public.invoice_payments (tenant_id, created_at desc);
create index if not exists invoice_payments_building_idx on public.invoice_payments (building_id, paid_on desc);

alter table public.invoice_payments enable row level security;

drop policy if exists invoice_payments_owner_select on public.invoice_payments;
create policy invoice_payments_owner_select on public.invoice_payments
  for select to authenticated using (owner_id = auth.uid());

drop policy if exists restrict_inactive_owner on public.invoice_payments;
create policy restrict_inactive_owner on public.invoice_payments
  as restrictive for all to authenticated
  using (public.account_is_active()) with check (public.account_is_active());

revoke all on public.invoice_payments from anon, public;
grant select on public.invoice_payments to authenticated;

-- Backfill: every bill already marked paid gets one payment + receipt number.
do $$
declare
  r record;
  v_no integer;
begin
  for r in
    select i.*
    from public.monthly_invoices i
    where i.status = 'paid'
      and not exists (select 1 from public.invoice_payments p where p.invoice_id = i.id)
    order by i.building_id, coalesce(i.paid_at, i.updated_at), i.id
  loop
    update public.pg_buildings
      set receipt_counter = receipt_counter + 1
      where id = r.building_id
      returning receipt_counter into v_no;
    insert into public.invoice_payments
      (owner_id, building_id, invoice_id, tenant_id, amount, payment_mode, paid_on, receipt_no, created_at)
    values (
      r.owner_id, r.building_id, r.id, r.tenant_id, r.amount,
      coalesce(r.payment_mode, 'cash'),
      (coalesce(r.paid_at, r.updated_at) at time zone 'Asia/Kolkata')::date,
      v_no,
      coalesce(r.paid_at, r.updated_at)
    );
  end loop;
  update public.monthly_invoices set amount_paid = amount where status = 'paid' and amount_paid < amount;
end
$$;

-- Records money received against one bill (full or part). Owner only.
-- Returns the new payment id (used to open its receipt).
create or replace function public.rpc_record_payment(
  p_invoice_id uuid,
  p_amount numeric,
  p_payment_mode text,
  p_paid_on date default null,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  v_inv public.monthly_invoices%rowtype;
  v_balance numeric;
  v_amount numeric := round(coalesce(p_amount, 0), 2);
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_paid_on date := coalesce(p_paid_on, v_today);
  v_no integer;
  v_id uuid;
begin
  if p_payment_mode not in ('upi', 'bank', 'cash') then
    raise exception 'Payment mode must be UPI, bank transfer or cash';
  end if;
  if v_amount <= 0 then
    raise exception 'Amount must be greater than zero';
  end if;
  if v_paid_on > v_today then
    raise exception 'Payment date cannot be in the future';
  end if;

  select * into v_inv from public.monthly_invoices
    where id = p_invoice_id and owner_id = uid
    for update;
  if not found then
    raise exception 'Invoice not found';
  end if;
  if v_inv.status = 'paid' then
    raise exception 'Invoice already marked paid';
  end if;

  v_balance := v_inv.amount - v_inv.amount_paid;
  if v_amount > v_balance then
    raise exception 'Amount is more than the balance due (₹%)', v_balance;
  end if;

  update public.pg_buildings
    set receipt_counter = receipt_counter + 1
    where id = v_inv.building_id
    returning receipt_counter into v_no;

  insert into public.invoice_payments
    (owner_id, building_id, invoice_id, tenant_id, amount, payment_mode, paid_on, note, receipt_no)
  values
    (v_inv.owner_id, v_inv.building_id, v_inv.id, v_inv.tenant_id, v_amount, p_payment_mode, v_paid_on,
     left(trim(coalesce(p_note, '')), 120), v_no)
  returning id into v_id;

  if v_inv.amount_paid + v_amount >= v_inv.amount then
    update public.monthly_invoices
      set amount_paid = amount, status = 'paid', payment_mode = p_payment_mode, paid_at = now()
      where id = v_inv.id;
  else
    update public.monthly_invoices
      set amount_paid = amount_paid + v_amount
      where id = v_inv.id;
  end if;

  return v_id;
end;
$$;

-- Old clients: "mark paid" = pay whatever is still due.
create or replace function public.rpc_mark_invoice_paid(p_invoice_id uuid, p_payment_mode text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  v_inv public.monthly_invoices%rowtype;
begin
  select * into v_inv from public.monthly_invoices
    where id = p_invoice_id and owner_id = uid;
  if not found then
    raise exception 'Invoice not found';
  end if;
  if v_inv.status = 'paid' then
    raise exception 'Invoice already marked paid';
  end if;
  perform public.rpc_record_payment(p_invoice_id, v_inv.amount - v_inv.amount_paid, p_payment_mode, null, '');
end;
$$;

-- Waiving a late fee can leave the bill fully covered by part payments: close it.
create or replace function public.rpc_waive_late_fee(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  v_inv public.monthly_invoices%rowtype;
  v_fee numeric := 0;
  v_last_mode text;
begin
  select * into v_inv from public.monthly_invoices
  where id = p_invoice_id and owner_id = uid
  for update;
  if not found then
    raise exception 'Invoice not found';
  end if;
  if v_inv.status = 'paid' then
    raise exception 'Paid invoice cannot be changed';
  end if;

  delete from public.invoice_charges
  where invoice_id = v_inv.id and kind = 'late_fee'
  returning amount into v_fee;

  update public.monthly_invoices
  set amount = amount - coalesce(v_fee, 0),
      late_fee_waived = true
  where id = v_inv.id;

  if v_inv.amount_paid > 0 and v_inv.amount_paid >= v_inv.amount - coalesce(v_fee, 0) then
    select payment_mode into v_last_mode from public.invoice_payments
      where invoice_id = v_inv.id order by created_at desc limit 1;
    update public.monthly_invoices
      set amount_paid = amount, status = 'paid', payment_mode = coalesce(v_last_mode, 'cash'), paid_at = now()
      where id = v_inv.id;
  end if;
end;
$$;

grant execute on function public.rpc_record_payment(uuid, numeric, text, date, text) to authenticated;
grant execute on function public.rpc_mark_invoice_paid(uuid, text) to authenticated;
grant execute on function public.rpc_waive_late_fee(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Bed transfers
-- ---------------------------------------------------------------------------

create table if not exists public.tenant_bed_moves (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  building_id uuid not null references public.pg_buildings (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  from_bed_id uuid references public.pg_beds (id) on delete set null,
  to_bed_id uuid references public.pg_beds (id) on delete set null,
  from_label text not null default '',
  to_label text not null default '',
  old_rent numeric(12, 2) not null,
  new_rent numeric(12, 2) not null,
  moved_at timestamptz not null default now()
);

create index if not exists tenant_bed_moves_tenant_idx on public.tenant_bed_moves (tenant_id, moved_at desc);

alter table public.tenant_bed_moves enable row level security;

drop policy if exists tenant_bed_moves_owner_select on public.tenant_bed_moves;
create policy tenant_bed_moves_owner_select on public.tenant_bed_moves
  for select to authenticated using (owner_id = auth.uid());

drop policy if exists tenant_bed_moves_staff_select on public.tenant_bed_moves;
create policy tenant_bed_moves_staff_select on public.tenant_bed_moves
  for select to authenticated using (building_id in (select public.nexpg_staff_building_ids()));

revoke all on public.tenant_bed_moves from anon, public;
grant select on public.tenant_bed_moves to authenticated;

-- Moves an active tenant to an empty bed in the same property.
-- Owner or caretaker; only the owner may change the rent (p_new_rent).
create or replace function public.rpc_transfer_tenant(
  p_tenant_id uuid,
  p_new_bed_id uuid,
  p_new_rent numeric default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  v_owner uuid;
  v_tenant public.tenants%rowtype;
  v_new public.pg_beds%rowtype;
  v_from_label text;
  v_to_label text;
  v_rent numeric;
begin
  select * into v_tenant from public.tenants where id = p_tenant_id for update;
  if not found then
    raise exception 'Tenant not found';
  end if;
  v_owner := public.nexpg_building_owner_for_actor(v_tenant.building_id);
  if v_tenant.owner_id <> v_owner then
    raise exception 'Tenant not found';
  end if;
  if v_tenant.status <> 'active' then
    raise exception 'Only an active tenant can change beds';
  end if;
  if p_new_bed_id = v_tenant.bed_id then
    raise exception 'Tenant is already on this bed';
  end if;

  select * into v_new from public.pg_beds where id = p_new_bed_id for update;
  if not found or v_new.building_id <> v_tenant.building_id then
    raise exception 'Choose an empty bed in the same property';
  end if;
  if v_new.status <> 'empty' then
    raise exception 'That bed is already occupied';
  end if;

  v_rent := v_tenant.monthly_rent;
  if p_new_rent is not null and p_new_rent <> v_tenant.monthly_rent then
    if uid <> v_owner then
      raise exception 'Only the owner can change rent';
    end if;
    if p_new_rent <= 0 then
      raise exception 'Rent must be greater than 0';
    end if;
    v_rent := round(p_new_rent, 2);
  end if;

  select r.name || ' · Bed ' || b.label into v_from_label
    from public.pg_beds b join public.pg_rooms r on r.id = b.room_id where b.id = v_tenant.bed_id;
  select r.name || ' · Bed ' || v_new.label into v_to_label
    from public.pg_rooms r where r.id = v_new.room_id;

  update public.pg_beds set status = 'empty' where id = v_tenant.bed_id and owner_id = v_owner;
  update public.tenants set bed_id = v_new.id, monthly_rent = v_rent where id = v_tenant.id;
  update public.pg_beds set status = 'occupied' where id = v_new.id;

  insert into public.tenant_bed_moves
    (owner_id, building_id, tenant_id, from_bed_id, to_bed_id, from_label, to_label, old_rent, new_rent)
  values
    (v_owner, v_tenant.building_id, v_tenant.id, v_tenant.bed_id, v_new.id,
     coalesce(v_from_label, ''), coalesce(v_to_label, ''), v_tenant.monthly_rent, v_rent);
end;
$$;

grant execute on function public.rpc_transfer_tenant(uuid, uuid, numeric) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Move-out notice (planned leaving date)
-- ---------------------------------------------------------------------------

alter table public.tenants
  add column if not exists move_out_on date;

-- Set or clear (p_date = null) the planned move-out date. Owner or caretaker.
create or replace function public.rpc_set_move_out(p_tenant_id uuid, p_date date)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_tenant public.tenants%rowtype;
begin
  perform public.nexpg_assert_owner();
  select * into v_tenant from public.tenants where id = p_tenant_id for update;
  if not found then
    raise exception 'Tenant not found';
  end if;
  v_owner := public.nexpg_building_owner_for_actor(v_tenant.building_id);
  if v_tenant.owner_id <> v_owner then
    raise exception 'Tenant not found';
  end if;
  if v_tenant.status <> 'active' then
    raise exception 'Tenant already vacated';
  end if;
  if p_date is not null and p_date < (now() at time zone 'Asia/Kolkata')::date - 1 then
    raise exception 'Move-out date cannot be in the past';
  end if;
  update public.tenants set move_out_on = p_date where id = v_tenant.id;
end;
$$;

grant execute on function public.rpc_set_move_out(uuid, date) to authenticated;
