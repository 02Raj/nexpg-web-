-- First-party, anonymous visitor IDs and short-lived web sessions. No IP or user agent is stored.
create table if not exists public.platform_visitors (
  id uuid primary key,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.platform_visit_sessions (
  id uuid primary key,
  visitor_id uuid not null references public.platform_visitors(id) on delete cascade,
  owner_id uuid references public.owner_profiles(id) on delete set null,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_path text not null,
  page_views integer not null default 1
);

create table if not exists public.platform_visit_days (
  visitor_id uuid not null references public.platform_visitors(id) on delete cascade,
  visit_day date not null,
  last_seen_at timestamptz not null default now(),
  primary key (visitor_id, visit_day)
);
create index platform_visit_days_day_idx on public.platform_visit_days(visit_day desc);

create index platform_visit_sessions_last_seen_idx on public.platform_visit_sessions(last_seen_at desc);
create index platform_visit_sessions_started_at_idx on public.platform_visit_sessions(started_at desc);
create index platform_visit_sessions_visitor_idx on public.platform_visit_sessions(visitor_id, started_at desc);

alter table public.platform_visitors enable row level security;
alter table public.platform_visit_sessions enable row level security;
alter table public.platform_visit_days enable row level security;
revoke all on public.platform_visitors, public.platform_visit_sessions, public.platform_visit_days from anon, authenticated;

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
  if auth.uid() is not null and public.is_platform_admin() then
    return;
  end if;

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
end;
$$;

revoke all on function public.rpc_track_platform_visit(uuid, uuid, text) from public;
grant execute on function public.rpc_track_platform_visit(uuid, uuid, text) to anon, authenticated;

create or replace function public.rpc_platform_activity()
returns json
language plpgsql security definer set search_path = public
as $$
declare
  today_start timestamptz := (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
begin
  if not public.is_platform_admin() then
    raise exception 'Not authorized';
  end if;

  return json_build_object(
    'as_of', now(),
    'live_visitors', (select count(distinct visitor_id) from platform_visit_sessions where last_seen_at >= now() - interval '2 minutes'),
    'live_owners', (select count(distinct owner_id) from platform_visit_sessions where owner_id is not null and last_seen_at >= now() - interval '2 minutes'),
    'visitors_today', (select count(*) from platform_visit_days where visit_day = (now() at time zone 'Asia/Kolkata')::date),
    'new_visitors_today', (select count(*) from platform_visitors where first_seen_at >= today_start),
    'returning_visitors_today', (
      select count(*) from platform_visit_days d
      join platform_visitors v on v.id = d.visitor_id
      where d.visit_day = (now() at time zone 'Asia/Kolkata')::date and v.first_seen_at < today_start
    ),
    'visitors_yesterday', (
      select count(*) from platform_visit_days
      where visit_day = (now() at time zone 'Asia/Kolkata')::date - 1
    ),
    'active_owners_today', (select count(distinct owner_id) from platform_visit_sessions where owner_id is not null and last_seen_at >= today_start),
    'sessions', (
      select coalesce(json_agg(row_to_json(x) order by x.last_seen_at desc), '[]'::json)
      from (
        select s.id, s.visitor_id, s.owner_id, op.full_name, op.email,
          s.started_at, s.last_seen_at, s.last_path, s.page_views,
          (v.first_seen_at < (date_trunc('day', s.started_at at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')) as returning
        from platform_visit_sessions s
        join platform_visitors v on v.id = s.visitor_id
        left join owner_profiles op on op.id = s.owner_id
        where s.last_seen_at >= today_start - interval '7 days'
        order by s.last_seen_at desc limit 100
      ) x
    ),
    'visitors_by_day', (
      select coalesce(json_agg(row_to_json(x) order by x.day), '[]'::json)
      from (
        select to_char(visit_day, 'YYYY-MM-DD') as day,
          count(*)::int as count
        from platform_visit_days
        where visit_day >= (now() at time zone 'Asia/Kolkata')::date - 13
        group by 1
      ) x
    )
  );
end;
$$;

revoke all on function public.rpc_platform_activity() from public, anon;
grant execute on function public.rpc_platform_activity() to authenticated;
