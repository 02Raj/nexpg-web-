-- Platform admin "check-in" emails to PG owners:
--   * rpc_platform_owner_checkin_context: everything the admin needs to see where
--     an owner is stuck (setup progress, billing, last activity, past emails);
--   * platform_owner_emails: log of every email sent, so nobody is emailed twice by mistake.

create table if not exists public.platform_owner_emails (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.owner_profiles (id) on delete cascade,
  to_email text not null,
  stage text not null default 'custom',
  subject text not null,
  headline text not null default '',
  body text not null,
  cta_label text,
  cta_path text,
  resend_id text,
  sent_by uuid default auth.uid(),
  sent_at timestamptz not null default now(),
  constraint platform_owner_emails_subject_len check (char_length(subject) between 1 and 200),
  constraint platform_owner_emails_headline_len check (char_length(headline) <= 200),
  constraint platform_owner_emails_body_len check (char_length(body) between 1 and 5000)
);

create index if not exists platform_owner_emails_owner_idx on public.platform_owner_emails (owner_id, sent_at desc);

alter table public.platform_owner_emails enable row level security;

drop policy if exists platform_owner_emails_admin_all on public.platform_owner_emails;
create policy platform_owner_emails_admin_all on public.platform_owner_emails
  for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

revoke all on public.platform_owner_emails from anon, public;
grant select, insert on public.platform_owner_emails to authenticated;

-- Usage snapshot of one owner. Optional tables (analytics, enquiries) are read
-- only when they exist, so this works whichever migrations are applied.
create or replace function public.rpc_platform_owner_checkin_context(p_owner_id uuid)
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  op public.owner_profiles%rowtype;
  today_ist date := (now() at time zone 'Asia/Kolkata')::date;
  v_period date := date_trunc('month', (now() at time zone 'Asia/Kolkata'))::date;
  v_last_web date;
  v_last_mobile date;
  v_web_days int := 0;
  v_mobile_days int := 0;
  v_enquiries int := 0;
  v_result json;
begin
  if not public.is_platform_admin() then
    raise exception 'Not authorized';
  end if;

  select * into op from public.owner_profiles where id = p_owner_id;
  if op.id is null then
    raise exception 'Owner not found';
  end if;

  if to_regclass('public.platform_owner_visit_days') is not null then
    execute 'select max(visit_day), count(*) filter (where visit_day >= $2 - 29)
             from public.platform_owner_visit_days where owner_id = $1'
      into v_last_web, v_web_days using p_owner_id, today_ist;
  end if;
  if to_regclass('public.platform_mobile_usage_days') is not null then
    execute 'select max(usage_day), count(distinct usage_day) filter (where usage_day >= $2 - 29)
             from public.platform_mobile_usage_days where owner_id = $1'
      into v_last_mobile, v_mobile_days using p_owner_id, today_ist;
  end if;
  if to_regclass('public.enquiries') is not null then
    execute 'select count(*) from public.enquiries where owner_id = $1' into v_enquiries using p_owner_id;
  end if;

  select json_build_object(
    'owner_id', op.id,
    'full_name', op.full_name,
    'email', op.email,
    'is_active', op.is_active,
    'signed_up_at', op.created_at,
    'days_since_signup', (today_ist - (op.created_at at time zone 'Asia/Kolkata')::date),
    'buildings', (select count(*) from pg_buildings where owner_id = op.id),
    'first_building_name', (select name from pg_buildings where owner_id = op.id order by created_at limit 1),
    'first_building_city', (select city from pg_buildings where owner_id = op.id order by created_at limit 1),
    'rooms', (select count(*) from pg_rooms where owner_id = op.id),
    'beds', (select count(*) from pg_beds where owner_id = op.id),
    'occupied_beds', (select count(*) from pg_beds where owner_id = op.id and status = 'occupied'),
    'active_tenants', (select count(*) from tenants where owner_id = op.id and status = 'active'),
    'tenants_total', (select count(*) from tenants where owner_id = op.id),
    'invoices_total', (select count(*) from monthly_invoices where owner_id = op.id),
    'invoices_this_month', (select count(*) from monthly_invoices where owner_id = op.id and billing_period = v_period),
    'paid_this_month', (select count(*) from monthly_invoices where owner_id = op.id and billing_period = v_period and status = 'paid'),
    'pending_this_month', (select count(*) from monthly_invoices where owner_id = op.id and billing_period = v_period and status = 'pending'),
    'pending_amount_this_month', (
      select coalesce(sum(amount), 0) from monthly_invoices
      where owner_id = op.id and billing_period = v_period and status = 'pending'
    ),
    'expenses_total', (select count(*) from expenses where owner_id = op.id),
    'caretakers', (select count(*) from building_staff where owner_id = op.id),
    'enquiries_total', v_enquiries,
    'last_tenant_added_at', (select max(created_at) from tenants where owner_id = op.id),
    'last_web_day', v_last_web,
    'last_mobile_day', v_last_mobile,
    'web_days_30', coalesce(v_web_days, 0),
    'mobile_days_30', coalesce(v_mobile_days, 0),
    'apk_status', (
      select a.status from apk_download_requests a
      where a.owner_id = op.id order by a.requested_at desc limit 1
    ),
    'open_feedback', (
      select count(*) from user_feedback
      where owner_id = op.id and status in ('new', 'read', 'in_progress')
    ),
    'emails_sent', (select count(*) from platform_owner_emails where owner_id = op.id),
    'last_email', (
      select row_to_json(e) from (
        select subject, stage, sent_at from platform_owner_emails
        where owner_id = op.id order by sent_at desc limit 1
      ) e
    ),
    'today', today_ist
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.rpc_platform_owner_checkin_context(uuid) from public, anon;
grant execute on function public.rpc_platform_owner_checkin_context(uuid) to authenticated;
