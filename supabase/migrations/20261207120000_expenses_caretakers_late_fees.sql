-- Expenses, caretaker (staff) logins and automatic late fees.
--
-- Backward compatible with deployed clients:
--   * only new tables / nullable-or-defaulted columns;
--   * RPC signatures are unchanged (rpc_add_tenant, rpc_vacate_tenant and
--     rpc_maybe_generate_invoices keep their arguments and return types);
--   * access is only widened for invited caretakers, never narrowed for owners.

-- ---------------------------------------------------------------------------
-- 1. Shared helpers
-- ---------------------------------------------------------------------------

-- Fills owner_id from the property, so rows written by a caretaker still belong
-- to the property owner (and nobody can attach a row to someone else's owner).
create or replace function public.nexpg_stamp_owner_from_building()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
begin
  select owner_id into v_owner from public.pg_buildings where id = new.building_id;
  if v_owner is null then
    raise exception 'Building not found';
  end if;
  new.owner_id := v_owner;
  return new;
end;
$$;

revoke execute on function public.nexpg_stamp_owner_from_building() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Caretakers (building staff)
-- ---------------------------------------------------------------------------

create table if not exists public.building_staff (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  building_id uuid not null references public.pg_buildings (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  role text not null default 'caretaker',
  created_at timestamptz not null default now(),
  constraint building_staff_email check (email = lower(trim(email)) and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint building_staff_name_len check (char_length(full_name) <= 80),
  constraint building_staff_phone check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  constraint building_staff_role check (role in ('caretaker')),
  constraint building_staff_unique unique (building_id, email)
);

create index if not exists building_staff_email_idx on public.building_staff (email);
create index if not exists building_staff_owner_idx on public.building_staff (owner_id);

create or replace function public.nexpg_building_staff_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.email := lower(trim(new.email));
  new.full_name := trim(coalesce(new.full_name, ''));
  new.phone := nullif(regexp_replace(coalesce(new.phone, ''), '\D', '', 'g'), '');
  return new;
end;
$$;

revoke execute on function public.nexpg_building_staff_before_write() from public, anon, authenticated;

drop trigger if exists trg_building_staff_owner on public.building_staff;
create trigger trg_building_staff_owner
  before insert or update on public.building_staff
  for each row execute function public.nexpg_stamp_owner_from_building();

drop trigger if exists trg_building_staff_normalize on public.building_staff;
create trigger trg_building_staff_normalize
  before insert or update on public.building_staff
  for each row execute function public.nexpg_building_staff_before_write();

-- The signed-in user's email, only once it is verified (email link or Google).
create or replace function public.nexpg_my_verified_email()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select lower(u.email)
  from auth.users u
  where u.id = auth.uid()
    and u.email_confirmed_at is not null;
$$;

-- Properties where the signed-in user is an invited caretaker of an active owner.
create or replace function public.nexpg_staff_building_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select s.building_id
  from public.building_staff s
  join public.pg_buildings b on b.id = s.building_id and b.owner_id = s.owner_id
  where s.email = public.nexpg_my_verified_email()
    and s.owner_id <> auth.uid()
    and coalesce(
      (select op.is_active from public.owner_profiles op where op.id = s.owner_id),
      true
    );
$$;

grant execute on function public.nexpg_my_verified_email() to authenticated;
grant execute on function public.nexpg_staff_building_ids() to authenticated;
revoke execute on function public.nexpg_my_verified_email() from public, anon;
revoke execute on function public.nexpg_staff_building_ids() from public, anon;

-- Owner of a property when the caller is its owner or caretaker; otherwise "not found".
create or replace function public.nexpg_building_owner_for_actor(p_building_id uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  v_owner uuid;
begin
  select owner_id into v_owner from public.pg_buildings where id = p_building_id;
  if v_owner is null then
    raise exception 'Building not found';
  end if;
  if v_owner = uid or p_building_id in (select public.nexpg_staff_building_ids()) then
    return v_owner;
  end if;
  raise exception 'Building not found';
end;
$$;

revoke execute on function public.nexpg_building_owner_for_actor(uuid) from public, anon, authenticated;

alter table public.building_staff enable row level security;

drop policy if exists building_staff_owner_all on public.building_staff;
create policy building_staff_owner_all on public.building_staff
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists building_staff_self_select on public.building_staff;
create policy building_staff_self_select on public.building_staff
  for select to authenticated
  using (email = (select public.nexpg_my_verified_email()));

revoke all on public.building_staff from anon, public;
grant select, insert, update, delete on public.building_staff to authenticated;

-- Caretakers can read the property, its rooms, beds and tenants.
drop policy if exists buildings_staff_select on public.pg_buildings;
create policy buildings_staff_select on public.pg_buildings
  for select to authenticated
  using (id in (select public.nexpg_staff_building_ids()));

drop policy if exists rooms_staff_select on public.pg_rooms;
create policy rooms_staff_select on public.pg_rooms
  for select to authenticated
  using (building_id in (select public.nexpg_staff_building_ids()));

drop policy if exists beds_staff_select on public.pg_beds;
create policy beds_staff_select on public.pg_beds
  for select to authenticated
  using (building_id in (select public.nexpg_staff_building_ids()));

drop policy if exists tenants_staff_select on public.tenants;
create policy tenants_staff_select on public.tenants
  for select to authenticated
  using (building_id in (select public.nexpg_staff_building_ids()));

-- Caretakers can raise and update maintenance tickets and guest stays.
-- owner_id always comes from the property, whoever writes the row.
drop trigger if exists trg_support_tickets_owner on public.support_tickets;
create trigger trg_support_tickets_owner
  before insert or update on public.support_tickets
  for each row execute function public.nexpg_stamp_owner_from_building();

drop trigger if exists trg_guest_stays_owner on public.guest_stays;
create trigger trg_guest_stays_owner
  before insert or update on public.guest_stays
  for each row execute function public.nexpg_stamp_owner_from_building();

drop policy if exists tickets_staff_all on public.support_tickets;
create policy tickets_staff_all on public.support_tickets
  for all to authenticated
  using (building_id in (select public.nexpg_staff_building_ids()))
  with check (building_id in (select public.nexpg_staff_building_ids()));

drop policy if exists guests_staff_all on public.guest_stays;
create policy guests_staff_all on public.guest_stays
  for all to authenticated
  using (building_id in (select public.nexpg_staff_building_ids()))
  with check (building_id in (select public.nexpg_staff_building_ids()));

-- Check-in: owner or caretaker. Rows belong to the property owner.
create or replace function public.rpc_add_tenant(
  p_bed_id uuid,
  p_full_name text,
  p_phone text,
  p_monthly_rent numeric,
  p_security_amount numeric,
  p_join_date date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_bed public.pg_beds%rowtype;
  v_tenant_id uuid;
  v_name text := trim(p_full_name);
  v_phone text := regexp_replace(p_phone, '\D', '', 'g');
begin
  perform public.nexpg_assert_owner();
  if char_length(v_name) < 2 then
    raise exception 'Name required';
  end if;
  if v_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'Enter a valid 10-digit Indian mobile';
  end if;
  if p_monthly_rent <= 0 then
    raise exception 'Rent must be greater than 0';
  end if;
  if p_security_amount < 0 then
    raise exception 'Security amount cannot be negative';
  end if;
  if p_join_date > (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'Join date cannot be in the future';
  end if;

  select * into v_bed from public.pg_beds where id = p_bed_id for update;
  if not found then
    raise exception 'Bed not found';
  end if;
  v_owner := public.nexpg_building_owner_for_actor(v_bed.building_id);
  if v_bed.owner_id <> v_owner then
    raise exception 'Bed not found';
  end if;
  if v_bed.status <> 'empty' then
    raise exception 'This bed is already occupied';
  end if;

  insert into public.tenants (
    owner_id, building_id, bed_id, full_name, phone, monthly_rent, join_date, status
  ) values (
    v_owner, v_bed.building_id, v_bed.id, v_name, v_phone, p_monthly_rent, p_join_date, 'active'
  ) returning id into v_tenant_id;

  insert into public.security_deposits (owner_id, building_id, tenant_id, amount, status)
  values (v_owner, v_bed.building_id, v_tenant_id, p_security_amount, 'held');

  update public.pg_beds set status = 'occupied' where id = v_bed.id;

  return v_tenant_id;
end;
$$;

-- Check-out: owner or caretaker.
create or replace function public.rpc_vacate_tenant(p_tenant_id uuid)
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

  update public.tenants set status = 'vacated', vacated_at = now() where id = v_tenant.id;

  update public.pg_beds set status = 'empty'
  where id = v_tenant.bed_id and owner_id = v_owner;

  update public.security_deposits set status = 'refund_due'
  where tenant_id = v_tenant.id and owner_id = v_owner and status = 'held';
end;
$$;

grant execute on function public.rpc_add_tenant(uuid, text, text, numeric, numeric, date) to authenticated;
grant execute on function public.rpc_vacate_tenant(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Expenses (owner only)
-- ---------------------------------------------------------------------------

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  building_id uuid not null references public.pg_buildings (id) on delete cascade,
  category text not null,
  amount numeric(12, 2) not null,
  spent_on date not null default ((now() at time zone 'Asia/Kolkata')::date),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint expenses_category check (
    category in ('electricity', 'water', 'salary', 'maintenance', 'groceries', 'internet', 'rent', 'other')
  ),
  constraint expenses_amount check (amount > 0 and amount <= 10000000),
  constraint expenses_note_len check (char_length(note) <= 200)
);

create index if not exists expenses_building_spent_idx on public.expenses (building_id, spent_on desc);

drop trigger if exists trg_expenses_owner on public.expenses;
create trigger trg_expenses_owner
  before insert or update on public.expenses
  for each row execute function public.nexpg_stamp_owner_from_building();

drop trigger if exists trg_expenses_updated on public.expenses;
create trigger trg_expenses_updated
  before update on public.expenses
  for each row execute function public.nexpg_set_updated_at();

alter table public.expenses enable row level security;

drop policy if exists expenses_owner_all on public.expenses;
create policy expenses_owner_all on public.expenses
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

revoke all on public.expenses from anon, public;
grant select, insert, update, delete on public.expenses to authenticated;

-- Same deactivated-account lock as the other owner tables (0008).
do $$
declare
  t text;
begin
  foreach t in array array['building_staff', 'expenses'] loop
    execute format('drop policy if exists restrict_inactive_owner on public.%I', t);
    execute format(
      'create policy restrict_inactive_owner on public.%I as restrictive for all to authenticated using (public.account_is_active()) with check (public.account_is_active())',
      t
    );
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- 4. Automatic late fees
-- ---------------------------------------------------------------------------

alter table public.pg_buildings
  add column if not exists late_fee_enabled boolean not null default false,
  add column if not exists late_fee_grace_days smallint not null default 5,
  add column if not exists late_fee_type text not null default 'flat',
  add column if not exists late_fee_amount numeric(12, 2) not null default 0,
  add column if not exists late_fee_cap numeric(12, 2),
  add column if not exists late_fee_since date;

alter table public.pg_buildings drop constraint if exists pg_buildings_late_fee_rules;
alter table public.pg_buildings add constraint pg_buildings_late_fee_rules check (
  late_fee_grace_days between 0 and 28
  and late_fee_type in ('flat', 'per_day')
  and late_fee_amount between 0 and 100000
  and (late_fee_cap is null or late_fee_cap > 0)
);

comment on column public.pg_buildings.late_fee_since is
  'Set when late fees are switched on; only bills that become overdue after this date get a fee.';

-- Turning late fees on starts the clock today, so old unpaid bills are not charged retroactively.
create or replace function public.nexpg_late_fee_since()
returns trigger
language plpgsql
as $$
begin
  if new.late_fee_enabled and (tg_op = 'INSERT' or not old.late_fee_enabled) then
    new.late_fee_since := (now() at time zone 'Asia/Kolkata')::date;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_buildings_late_fee_since on public.pg_buildings;
create trigger trg_buildings_late_fee_since
  before insert or update on public.pg_buildings
  for each row execute function public.nexpg_late_fee_since();

alter table public.monthly_invoices
  add column if not exists late_fee_waived boolean not null default false;

alter table public.invoice_charges
  add column if not exists kind text not null default 'manual';
alter table public.invoice_charges drop constraint if exists invoice_charges_kind;
alter table public.invoice_charges add constraint invoice_charges_kind check (kind in ('manual', 'late_fee'));
create unique index if not exists invoice_charges_one_late_fee
  on public.invoice_charges (invoice_id) where kind = 'late_fee';
create index if not exists invoice_charges_invoice_idx on public.invoice_charges (invoice_id);

-- Adds or tops up the late fee on every overdue, unpaid bill of a property.
-- Due date = the property's rent day in the bill's month (or the day the bill
-- was created, for mid-month joiners). A fee starts the day after due + grace.
create or replace function public.nexpg_apply_late_fees(p_building_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  b public.pg_buildings%rowtype;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  r record;
  v_dim integer;
  v_due date;
  v_deadline date;
  v_days integer;
  v_fee numeric;
  v_label text;
  v_existing public.invoice_charges%rowtype;
  v_changed integer := 0;
begin
  select * into b from public.pg_buildings where id = p_building_id;
  if not found or not b.late_fee_enabled or b.late_fee_amount <= 0 then
    return 0;
  end if;

  for r in
    select i.*
    from public.monthly_invoices i
    where i.building_id = p_building_id
      and i.owner_id = b.owner_id
      and i.status = 'pending'
      and not i.late_fee_waived
    for update
  loop
    v_dim := extract(day from (r.billing_period + interval '1 month - 1 day'))::integer;
    v_due := greatest(
      r.billing_period + (least(b.billing_date, v_dim) - 1),
      (r.created_at at time zone 'Asia/Kolkata')::date
    );
    v_deadline := v_due + b.late_fee_grace_days;
    if b.late_fee_since is not null and v_deadline < b.late_fee_since then
      continue;
    end if;
    v_days := v_today - v_deadline;
    if v_days <= 0 then
      continue;
    end if;

    if b.late_fee_type = 'per_day' then
      v_fee := b.late_fee_amount * v_days;
      v_label := format('Late fee (%s days)', v_days);
    else
      v_fee := b.late_fee_amount;
      v_label := 'Late fee';
    end if;
    if b.late_fee_cap is not null then
      v_fee := least(v_fee, b.late_fee_cap);
    end if;
    v_fee := round(v_fee, 2);
    if v_fee <= 0 then
      continue;
    end if;

    select * into v_existing
    from public.invoice_charges
    where invoice_id = r.id and kind = 'late_fee';

    if found then
      -- Only ever grows automatically; lowering a fee is the owner's call (waive).
      if v_existing.amount >= v_fee then
        continue;
      end if;
      update public.invoice_charges set amount = v_fee, label = v_label where id = v_existing.id;
      update public.monthly_invoices set amount = amount + (v_fee - v_existing.amount) where id = r.id;
    else
      insert into public.invoice_charges (owner_id, building_id, invoice_id, label, amount, kind)
      values (r.owner_id, r.building_id, r.id, v_label, v_fee, 'late_fee');
      update public.monthly_invoices set amount = amount + v_fee where id = r.id;
    end if;
    v_changed := v_changed + 1;
  end loop;

  return v_changed;
end;
$$;

revoke execute on function public.nexpg_apply_late_fees(uuid) from public, anon, authenticated;

-- Owner-triggered run (e.g. right after saving the rules or opening Payments).
create or replace function public.rpc_apply_late_fees(p_building_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
begin
  perform 1 from public.pg_buildings where id = p_building_id and owner_id = uid;
  if not found then
    raise exception 'Building not found';
  end if;
  return public.nexpg_apply_late_fees(p_building_id);
end;
$$;

-- Owner removes the late fee from one bill; it is not added back.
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
end;
$$;

-- Auto-bill on/after the rent day, then apply late fees. Same signature as before,
-- so the already-installed apps get late fees as soon as the owner opens them.
create or replace function public.rpc_maybe_generate_invoices(p_building_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  v_billing smallint;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_created integer := 0;
begin
  select billing_date into v_billing
  from public.pg_buildings
  where id = p_building_id and owner_id = uid;

  if v_billing is null then
    raise exception 'Building not found';
  end if;

  if extract(day from v_today)::integer >= v_billing then
    v_created := public.rpc_generate_invoices(p_building_id);
  end if;

  perform public.nexpg_apply_late_fees(p_building_id);
  return v_created;
end;
$$;

grant execute on function public.rpc_apply_late_fees(uuid) to authenticated;
grant execute on function public.rpc_waive_late_fee(uuid) to authenticated;
grant execute on function public.rpc_maybe_generate_invoices(uuid) to authenticated;
