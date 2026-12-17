-- Admin overview. Calendar days use India Standard Time, matching visit tracking.
create table if not exists public.platform_owner_visit_days (
  owner_id uuid not null references public.owner_profiles(id) on delete cascade,
  visit_day date not null,
  last_seen_at timestamptz not null default now(),
  primary key (owner_id, visit_day)
);
create index if not exists platform_owner_visit_days_day_idx on public.platform_owner_visit_days(visit_day desc);
alter table public.platform_owner_visit_days enable row level security;
revoke all on public.platform_owner_visit_days from public, anon, authenticated;

-- Seed only the last observed day; earlier days of a long session are unknown.
insert into public.platform_owner_visit_days(owner_id, visit_day, last_seen_at)
select owner_id, (last_seen_at at time zone 'Asia/Kolkata')::date, max(last_seen_at)
from public.platform_visit_sessions where owner_id is not null
group by owner_id, (last_seen_at at time zone 'Asia/Kolkata')::date
on conflict (owner_id, visit_day) do update set last_seen_at = greatest(platform_owner_visit_days.last_seen_at, excluded.last_seen_at);

create or replace function public.rpc_track_platform_visit(p_visitor_id uuid, p_session_id uuid, p_path text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  clean_path text := left(p_path, 160);
begin
  if p_visitor_id is null or p_session_id is null or
     clean_path is null or clean_path !~ '^/[a-zA-Z0-9/_-]*$' or
     clean_path ~ '^/(platform|api)(/|$)' then
    return;
  end if;
  if auth.uid() is not null and public.is_platform_admin() then return; end if;

  insert into public.platform_visitors(id) values (p_visitor_id)
    on conflict (id) do update set last_seen_at = now();
  insert into public.platform_visit_days(visitor_id, visit_day)
  values (p_visitor_id, (now() at time zone 'Asia/Kolkata')::date)
    on conflict (visitor_id, visit_day) do update set last_seen_at = now();
  insert into public.platform_visit_sessions(id, visitor_id, owner_id, last_path)
  values (p_session_id, p_visitor_id, auth.uid(), clean_path)
    on conflict (id) do update set
      last_seen_at = now(),
      owner_id = coalesce(auth.uid(), platform_visit_sessions.owner_id),
      page_views = platform_visit_sessions.page_views +
        case when platform_visit_sessions.last_path <> clean_path then 1 else 0 end,
      last_path = clean_path
    where platform_visit_sessions.visitor_id = excluded.visitor_id;
  if auth.uid() is not null then
    insert into public.platform_owner_visit_days(owner_id, visit_day)
    values (auth.uid(), (now() at time zone 'Asia/Kolkata')::date)
      on conflict (owner_id, visit_day) do update set last_seen_at = now();
  end if;
end;
$$;
revoke all on function public.rpc_track_platform_visit(uuid, uuid, text) from public;
grant execute on function public.rpc_track_platform_visit(uuid, uuid, text) to anon, authenticated;

-- Authenticated native app opens. One row per owner, platform and India day.
create table if not exists public.platform_mobile_usage_days (
  owner_id uuid not null references public.owner_profiles(id) on delete cascade,
  usage_day date not null,
  platform text not null check (platform in ('android', 'ios')),
  last_seen_at timestamptz not null default now(),
  primary key (owner_id, usage_day, platform)
);
create index if not exists platform_mobile_usage_days_day_idx on public.platform_mobile_usage_days(usage_day desc);
alter table public.platform_mobile_usage_days enable row level security;
revoke all on public.platform_mobile_usage_days from public, anon, authenticated;

create or replace function public.rpc_record_mobile_usage(p_platform text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or p_platform is null or p_platform not in ('android', 'ios') or public.is_platform_admin() then return; end if;
  insert into public.platform_mobile_usage_days(owner_id, usage_day, platform)
  values(auth.uid(), (now() at time zone 'Asia/Kolkata')::date, p_platform)
  on conflict (owner_id, usage_day, platform) do update set last_seen_at = now();
end;
$$;
revoke all on function public.rpc_record_mobile_usage(text) from public, anon;
grant execute on function public.rpc_record_mobile_usage(text) to authenticated;

create or replace function public.rpc_platform_dashboard()
returns json
language plpgsql security definer set search_path = public
as $$
declare
  today_ist date := (now() at time zone 'Asia/Kolkata')::date;
  today_start timestamptz := (today_ist::timestamp at time zone 'Asia/Kolkata');
begin
  if not public.is_platform_admin() then
    raise exception 'Not authorized';
  end if;

  return json_build_object(
    'as_of', now(),
    'total_owners', (select count(*) from owner_profiles),
    'active_owners', (select count(*) from owner_profiles where is_active),
    'inactive_owners', (select count(*) from owner_profiles where not is_active),
    'new_owners_today', (select count(*) from owner_profiles where created_at >= today_start),
    'new_owners_yesterday', (select count(*) from owner_profiles where created_at >= today_start - interval '1 day' and created_at < today_start),
    'new_owners_7d', (select count(*) from owner_profiles where created_at >= today_start - interval '6 days'),
    'new_owners_30d', (select count(*) from owner_profiles where created_at >= today_start - interval '29 days'),
    'owners_with_property', (select count(distinct owner_id) from pg_buildings),
    'total_buildings', (select count(*) from pg_buildings),
    'active_pg_tenants', (select count(*) from tenants where status = 'active'),
    'apk_pending', (select count(*) from apk_download_requests where status = 'pending'),
    'contact_new', (select count(*) from contact_inquiries where status = 'new'),
    'feedback_new', (select count(*) from user_feedback where status = 'new'),
    -- These are signed-in web owners with optional analytics enabled.
    'web_owners_today', (select count(*) from platform_owner_visit_days where visit_day = today_ist),
    'web_owners_7d', (select count(distinct owner_id) from platform_owner_visit_days where visit_day >= today_ist - 6),
    'web_owners_30d', (select count(distinct owner_id) from platform_owner_visit_days where visit_day >= today_ist - 29),
    'consistent_web_owners_7d', (
      select count(*) from (
        select owner_id
        from platform_owner_visit_days
        where visit_day >= today_ist - 6
        group by owner_id
        having count(*) >= 2
      ) repeat_owners
    ),
    'mobile_owners_today', (select count(distinct owner_id) from platform_mobile_usage_days where usage_day = today_ist),
    'app_owners_today', (
      select count(*) from (
        select owner_id from platform_owner_visit_days where visit_day = today_ist
        union
        select owner_id from platform_mobile_usage_days where usage_day = today_ist
      ) owners
    ),
    'app_owners_7d', (
      select count(*) from (
        select owner_id from platform_owner_visit_days where visit_day >= today_ist - 6
        union
        select owner_id from platform_mobile_usage_days where usage_day >= today_ist - 6
      ) owners
    ),
    'app_owners_30d', (
      select count(*) from (
        select owner_id from platform_owner_visit_days where visit_day >= today_ist - 29
        union
        select owner_id from platform_mobile_usage_days where usage_day >= today_ist - 29
      ) owners
    ),
    'consistent_app_owners_7d', (
      select count(*) from (
        select owner_id from (
          select owner_id, visit_day as day from platform_owner_visit_days where visit_day >= today_ist - 6
          union
          select owner_id, usage_day as day from platform_mobile_usage_days where usage_day >= today_ist - 6
        ) owner_days group by owner_id having count(*) >= 2
      ) repeat_owners
    ),
    'signups_by_day', (
      select coalesce(json_agg(row_to_json(d) order by d.day), '[]'::json)
      from (
        select to_char((created_at at time zone 'Asia/Kolkata')::date, 'YYYY-MM-DD') as day, count(*)::int as count
        from owner_profiles
        where created_at >= today_start - interval '13 days'
        group by 1
      ) d
    ),
    'recent_owners', (
      select coalesce(json_agg(row_to_json(o) order by o.created_at desc), '[]'::json)
      from (
        select id, full_name, email, created_at,
          exists(select 1 from pg_buildings b where b.owner_id = op.id) as has_property
        from owner_profiles op
        order by created_at desc limit 5
      ) o
    )
  );
end;
$$;

revoke all on function public.rpc_platform_dashboard() from public, anon;
grant execute on function public.rpc_platform_dashboard() to authenticated;
