-- Enquiries (lead tracker), tenant documents (KYC checklist + private files)
-- and staff salaries.
--
-- Backward compatible with deployed clients:
--   * only new tables, new RPCs and defaulted/nullable columns;
--   * no existing RPC signature changes.
-- Apply after 20261216100000_payments_receipts_transfers.sql.

-- ---------------------------------------------------------------------------
-- 0. Helper: properties the signed-in user can work in (owner or caretaker)
-- ---------------------------------------------------------------------------

create or replace function public.nexpg_actor_building_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select b.id from public.pg_buildings b where b.owner_id = auth.uid()
  union
  select public.nexpg_staff_building_ids();
$$;

revoke execute on function public.nexpg_actor_building_ids() from public, anon;
grant execute on function public.nexpg_actor_building_ids() to authenticated;

-- ---------------------------------------------------------------------------
-- 1. Enquiries — owner and caretakers
-- ---------------------------------------------------------------------------

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  building_id uuid not null references public.pg_buildings (id) on delete cascade,
  full_name text not null,
  phone text not null,
  source text not null default 'call',
  budget numeric(12, 2),
  sharing smallint,
  move_in_on date,
  status text not null default 'new',
  visit_on date,
  follow_up_on date,
  note text not null default '',
  converted_tenant_id uuid references public.tenants (id) on delete set null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint enquiries_name_len check (char_length(trim(full_name)) between 1 and 80),
  constraint enquiries_phone check (phone ~ '^[6-9][0-9]{9}$'),
  constraint enquiries_source check (source in ('walk_in', 'call', 'whatsapp', 'online', 'referral', 'other')),
  constraint enquiries_budget check (budget is null or (budget > 0 and budget <= 1000000)),
  constraint enquiries_sharing check (sharing is null or sharing between 1 and 8),
  constraint enquiries_status check (status in ('new', 'visit_booked', 'visited', 'converted', 'lost')),
  constraint enquiries_note_len check (char_length(note) <= 300)
);

create index if not exists enquiries_building_idx on public.enquiries (building_id, created_at desc);
create index if not exists enquiries_owner_idx on public.enquiries (owner_id);

create or replace function public.nexpg_enquiries_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.full_name := trim(new.full_name);
  new.phone := right(regexp_replace(coalesce(new.phone, ''), '\D', '', 'g'), 10);
  new.note := trim(coalesce(new.note, ''));
  return new;
end;
$$;

revoke execute on function public.nexpg_enquiries_before_write() from public, anon, authenticated;

drop trigger if exists trg_enquiries_normalize on public.enquiries;
create trigger trg_enquiries_normalize
  before insert or update on public.enquiries
  for each row execute function public.nexpg_enquiries_before_write();

drop trigger if exists trg_enquiries_owner on public.enquiries;
create trigger trg_enquiries_owner
  before insert or update on public.enquiries
  for each row execute function public.nexpg_stamp_owner_from_building();

drop trigger if exists trg_enquiries_updated on public.enquiries;
create trigger trg_enquiries_updated
  before update on public.enquiries
  for each row execute function public.nexpg_set_updated_at();

alter table public.enquiries enable row level security;

drop policy if exists enquiries_owner_all on public.enquiries;
create policy enquiries_owner_all on public.enquiries
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists enquiries_staff_all on public.enquiries;
create policy enquiries_staff_all on public.enquiries
  for all to authenticated
  using (building_id in (select public.nexpg_staff_building_ids()))
  with check (building_id in (select public.nexpg_staff_building_ids()));

revoke all on public.enquiries from anon, public;
grant select, insert, update, delete on public.enquiries to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Tenant documents — owner and caretakers
-- ---------------------------------------------------------------------------

-- Checklist items marked done, with or without a file (e.g. original Aadhaar
-- seen, agreement signed on paper).
alter table public.tenants
  add column if not exists docs_done text[] not null default '{}';

alter table public.tenants drop constraint if exists tenants_docs_done_kinds;
alter table public.tenants add constraint tenants_docs_done_kinds
  check (docs_done <@ array['id_proof', 'photo', 'agreement', 'police']::text[]);

create table if not exists public.tenant_documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  building_id uuid not null references public.pg_buildings (id) on delete cascade,
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  kind text not null,
  storage_path text not null unique,
  file_name text not null default '',
  mime_type text not null,
  size_bytes integer not null,
  uploaded_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  constraint tenant_documents_kind check (kind in ('id_proof', 'photo', 'agreement', 'police', 'other')),
  constraint tenant_documents_mime check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  constraint tenant_documents_size check (size_bytes > 0 and size_bytes <= 5242880),
  constraint tenant_documents_name_len check (char_length(file_name) <= 120)
);

create index if not exists tenant_documents_tenant_idx on public.tenant_documents (tenant_id, created_at desc);
create index if not exists tenant_documents_owner_idx on public.tenant_documents (owner_id);

-- The property always comes from the tenant, and the file must live in that
-- tenant's folder: <building_id>/<tenant_id>/<file>.
create or replace function public.nexpg_tenant_documents_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_building uuid;
begin
  select building_id into v_building from public.tenants where id = new.tenant_id;
  if v_building is null then
    raise exception 'Tenant not found';
  end if;
  new.building_id := v_building;
  if new.storage_path not like (v_building::text || '/' || new.tenant_id::text || '/%') then
    raise exception 'Invalid document path';
  end if;
  return new;
end;
$$;

revoke execute on function public.nexpg_tenant_documents_before_write() from public, anon, authenticated;

-- Triggers fire in name order: building first, then owner stamp.
drop trigger if exists trg_tenant_documents_a_building on public.tenant_documents;
create trigger trg_tenant_documents_a_building
  before insert or update on public.tenant_documents
  for each row execute function public.nexpg_tenant_documents_before_write();

drop trigger if exists trg_tenant_documents_b_owner on public.tenant_documents;
create trigger trg_tenant_documents_b_owner
  before insert or update on public.tenant_documents
  for each row execute function public.nexpg_stamp_owner_from_building();

alter table public.tenant_documents enable row level security;

drop policy if exists tenant_documents_owner_all on public.tenant_documents;
create policy tenant_documents_owner_all on public.tenant_documents
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists tenant_documents_staff_all on public.tenant_documents;
create policy tenant_documents_staff_all on public.tenant_documents
  for all to authenticated
  using (building_id in (select public.nexpg_staff_building_ids()))
  with check (building_id in (select public.nexpg_staff_building_ids()));

revoke all on public.tenant_documents from anon, public;
grant select, insert, delete on public.tenant_documents to authenticated;

-- Tick / untick a checklist item. Owner or caretaker.
create or replace function public.rpc_set_tenant_doc(p_tenant_id uuid, p_kind text, p_done boolean)
returns text[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_building uuid;
  v_done text[];
begin
  if p_kind not in ('id_proof', 'photo', 'agreement', 'police') then
    raise exception 'Unknown document';
  end if;
  select building_id into v_building from public.tenants where id = p_tenant_id;
  if v_building is null then
    raise exception 'Tenant not found';
  end if;
  perform public.nexpg_building_owner_for_actor(v_building);

  update public.tenants
  set docs_done = case
        when p_done then (select array_agg(distinct k order by k) from unnest(array_append(docs_done, p_kind)) k)
        else array_remove(docs_done, p_kind)
      end
  where id = p_tenant_id
  returning docs_done into v_done;

  return v_done;
end;
$$;

revoke execute on function public.rpc_set_tenant_doc(uuid, text, boolean) from public, anon;
grant execute on function public.rpc_set_tenant_doc(uuid, text, boolean) to authenticated;

-- Private storage bucket. Files are only ever shown through short-lived signed
-- URLs; nothing here is public.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tenant-docs',
  'tenant-docs',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists tenant_docs_select on storage.objects;
create policy tenant_docs_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'tenant-docs'
    and (storage.foldername(name))[1] in (select b::text from public.nexpg_actor_building_ids() as a(b))
    and public.account_is_active()
  );

drop policy if exists tenant_docs_insert on storage.objects;
create policy tenant_docs_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'tenant-docs'
    and (storage.foldername(name))[1] in (select b::text from public.nexpg_actor_building_ids() as a(b))
    and public.account_is_active()
  );

drop policy if exists tenant_docs_delete on storage.objects;
create policy tenant_docs_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'tenant-docs'
    and (storage.foldername(name))[1] in (select b::text from public.nexpg_actor_building_ids() as a(b))
    and public.account_is_active()
  );

-- ---------------------------------------------------------------------------
-- 3. Staff & salaries — owner only
-- ---------------------------------------------------------------------------

create table if not exists public.staff_members (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  building_id uuid not null references public.pg_buildings (id) on delete cascade,
  full_name text not null,
  role text not null default 'other',
  phone text,
  monthly_salary numeric(12, 2) not null,
  pay_day smallint not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_members_name_len check (char_length(trim(full_name)) between 1 and 80),
  constraint staff_members_role check (role in ('cook', 'cleaner', 'security', 'manager', 'caretaker', 'other')),
  constraint staff_members_phone check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  constraint staff_members_salary check (monthly_salary > 0 and monthly_salary <= 1000000),
  constraint staff_members_pay_day check (pay_day between 1 and 28)
);

create index if not exists staff_members_building_idx on public.staff_members (building_id);
create index if not exists staff_members_owner_idx on public.staff_members (owner_id);

create or replace function public.nexpg_staff_members_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.full_name := trim(new.full_name);
  new.phone := nullif(right(regexp_replace(coalesce(new.phone, ''), '\D', '', 'g'), 10), '');
  return new;
end;
$$;

revoke execute on function public.nexpg_staff_members_before_write() from public, anon, authenticated;

drop trigger if exists trg_staff_members_normalize on public.staff_members;
create trigger trg_staff_members_normalize
  before insert or update on public.staff_members
  for each row execute function public.nexpg_staff_members_before_write();

drop trigger if exists trg_staff_members_owner on public.staff_members;
create trigger trg_staff_members_owner
  before insert or update on public.staff_members
  for each row execute function public.nexpg_stamp_owner_from_building();

drop trigger if exists trg_staff_members_updated on public.staff_members;
create trigger trg_staff_members_updated
  before update on public.staff_members
  for each row execute function public.nexpg_set_updated_at();

alter table public.staff_members enable row level security;

drop policy if exists staff_members_owner_all on public.staff_members;
create policy staff_members_owner_all on public.staff_members
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

revoke all on public.staff_members from anon, public;
grant select, insert, update, delete on public.staff_members to authenticated;

-- A salary is an ordinary 'salary' expense linked to the staff member and the
-- month it pays for, so profit reports pick it up with no extra work.
alter table public.expenses
  add column if not exists staff_member_id uuid references public.staff_members (id) on delete set null,
  add column if not exists salary_month date;

create unique index if not exists expenses_salary_once_idx
  on public.expenses (staff_member_id, salary_month)
  where staff_member_id is not null and salary_month is not null;

create or replace function public.rpc_pay_salary(
  p_staff_id uuid,
  p_month date,
  p_amount numeric default null,
  p_paid_on date default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  s public.staff_members%rowtype;
  v_month date := date_trunc('month', coalesce(p_month, (now() at time zone 'Asia/Kolkata')::date))::date;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_paid_on date := coalesce(p_paid_on, (now() at time zone 'Asia/Kolkata')::date);
  v_amount numeric;
  v_id uuid;
begin
  select * into s from public.staff_members where id = p_staff_id;
  if s.id is null or s.owner_id <> uid then
    raise exception 'Staff member not found';
  end if;

  v_amount := coalesce(p_amount, s.monthly_salary);
  if v_amount <= 0 or v_amount > 1000000 then
    raise exception 'Enter a valid salary amount';
  end if;
  if v_paid_on > v_today then
    raise exception 'Payment date cannot be in the future';
  end if;
  if v_month > date_trunc('month', v_today)::date then
    raise exception 'Cannot pay salary for a future month';
  end if;

  if exists (
    select 1 from public.expenses
    where staff_member_id = s.id and salary_month = v_month
  ) then
    raise exception 'Salary for % is already paid', to_char(v_month, 'Mon YYYY');
  end if;

  insert into public.expenses (owner_id, building_id, category, amount, spent_on, note, staff_member_id, salary_month)
  values (
    uid,
    s.building_id,
    'salary',
    v_amount,
    v_paid_on,
    left(s.full_name || ' · ' || to_char(v_month, 'Mon YYYY') || ' salary', 200),
    s.id,
    v_month
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.rpc_pay_salary(uuid, date, numeric, date) from public, anon;
grant execute on function public.rpc_pay_salary(uuid, date, numeric, date) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Deactivated-account lock on the new tables
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['enquiries', 'tenant_documents', 'staff_members'] loop
    execute format('drop policy if exists restrict_inactive_owner on public.%I', t);
    execute format(
      'create policy restrict_inactive_owner on public.%I as restrictive for all to authenticated using (public.account_is_active()) with check (public.account_is_active())',
      t
    );
  end loop;
end
$$;
