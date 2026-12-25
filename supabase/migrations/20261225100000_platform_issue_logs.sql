-- User-wise error and flow logs for the platform admin.
-- Captures the page, product flow, and the message the owner saw. No IP, password, or query string.

create table if not exists public.platform_issue_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  kind text not null check (kind in ('error', 'flow')),
  owner_id uuid references public.owner_profiles(id) on delete set null,
  attempted_email text,
  session_id uuid not null,
  platform text not null check (platform in ('web', 'android', 'ios')),
  path text not null,
  flow text not null,
  action text,
  message text not null,
  detail text,
  is_new_owner boolean not null default false,
  browser text,
  fingerprint text not null,
  occurrence_count integer not null default 1
);

create index if not exists platform_issue_events_created_idx
  on public.platform_issue_events (created_at desc);
create index if not exists platform_issue_events_owner_idx
  on public.platform_issue_events (owner_id, created_at desc);
create index if not exists platform_issue_events_email_idx
  on public.platform_issue_events (attempted_email, created_at desc);
create index if not exists platform_issue_events_session_idx
  on public.platform_issue_events (session_id, created_at desc);
create index if not exists platform_issue_events_new_idx
  on public.platform_issue_events (is_new_owner, created_at desc);
create index if not exists platform_issue_events_dedupe_idx
  on public.platform_issue_events (session_id, fingerprint, kind, last_seen_at desc);

alter table public.platform_issue_events enable row level security;
revoke all on public.platform_issue_events from anon, authenticated;

create or replace function public.rpc_record_platform_issue(
  p_session_id uuid,
  p_kind text,
  p_platform text,
  p_path text,
  p_flow text,
  p_action text,
  p_message text,
  p_detail text,
  p_email text,
  p_browser text,
  p_fingerprint text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_kind text := lower(trim(coalesce(p_kind, '')));
  clean_platform text := lower(trim(coalesce(p_platform, '')));
  clean_path text := left(trim(coalesce(p_path, '/')), 160);
  clean_flow text := left(trim(coalesce(p_flow, 'other')), 40);
  clean_action text := nullif(left(trim(coalesce(p_action, '')), 60), '');
  clean_message text := left(trim(coalesce(p_message, '')), 400);
  clean_detail text := nullif(left(trim(coalesce(p_detail, '')), 400), '');
  clean_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  clean_browser text := nullif(left(trim(coalesce(p_browser, '')), 40), '');
  clean_fingerprint text := left(trim(coalesce(p_fingerprint, '')), 180);
  uid uuid := auth.uid();
  owner_created timestamptz;
  new_owner boolean := false;
  existing_id uuid;
  hour_count integer;
begin
  if p_session_id is null then
    return;
  end if;
  if uid is not null and public.is_platform_admin() then
    return;
  end if;
  if clean_kind not in ('error', 'flow') then
    return;
  end if;
  if clean_platform not in ('web', 'android', 'ios') then
    return;
  end if;
  if clean_path !~ '^/[a-zA-Z0-9/_.:-]*$' or clean_path ~ '^/(platform|api)(/|$)' then
    return;
  end if;
  if clean_message = '' or clean_fingerprint = '' then
    return;
  end if;
  if clean_email is not null and clean_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    clean_email := null;
  end if;
  if clean_email is not null then
    clean_email := left(clean_email, 120);
  end if;

  if uid is not null then
    select created_at into owner_created from public.owner_profiles where id = uid;
    new_owner := owner_created is not null and owner_created >= now() - interval '7 days';
  end if;
  if uid is null and clean_flow in ('signup', 'login', 'confirm_email', 'reset_password') then
    new_owner := true;
  end if;

  select count(*)::int into hour_count
  from public.platform_issue_events
  where session_id = p_session_id
    and created_at >= now() - interval '1 hour';
  if hour_count >= 60 then
    return;
  end if;

  select id into existing_id
  from public.platform_issue_events
  where session_id = p_session_id
    and fingerprint = clean_fingerprint
    and kind = clean_kind
    and last_seen_at >= now() - interval '2 minutes'
  order by last_seen_at desc
  limit 1;

  if existing_id is not null then
    update public.platform_issue_events
    set
      last_seen_at = now(),
      occurrence_count = occurrence_count + 1,
      owner_id = coalesce(uid, owner_id),
      attempted_email = coalesce(clean_email, attempted_email),
      is_new_owner = is_new_owner or new_owner
    where id = existing_id;
    return;
  end if;

  insert into public.platform_issue_events (
    kind, owner_id, attempted_email, session_id, platform, path, flow, action,
    message, detail, is_new_owner, browser, fingerprint
  ) values (
    clean_kind, uid, clean_email, p_session_id, clean_platform, clean_path, clean_flow, clean_action,
    clean_message, clean_detail, new_owner, clean_browser, clean_fingerprint
  );
end;
$$;

revoke all on function public.rpc_record_platform_issue(uuid, text, text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.rpc_record_platform_issue(uuid, text, text, text, text, text, text, text, text, text, text) to anon, authenticated;

create or replace function public.rpc_platform_issues()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  today_start timestamptz := (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
begin
  if not public.is_platform_admin() then
    raise exception 'Not authorized';
  end if;

  delete from public.platform_issue_events
  where created_at < now() - interval '30 days';

  return json_build_object(
    'as_of', now(),
    'errors_today', (
      select coalesce(sum(occurrence_count), 0)::int
      from platform_issue_events
      where kind = 'error' and last_seen_at >= today_start
    ),
    'users_today', (
      select count(*)::int from (
        select distinct coalesce(owner_id::text, attempted_email, session_id::text)
        from platform_issue_events
        where kind = 'error' and last_seen_at >= today_start
      ) u
    ),
    'new_signup_errors_today', (
      select coalesce(sum(occurrence_count), 0)::int
      from platform_issue_events
      where kind = 'error' and is_new_owner and last_seen_at >= today_start
    ),
    'errors_7d', (
      select coalesce(sum(occurrence_count), 0)::int
      from platform_issue_events
      where kind = 'error' and last_seen_at >= now() - interval '7 days'
    ),
    'users', (
      select coalesce(json_agg(row_to_json(x) order by x.last_error_at desc), '[]'::json)
      from (
        select
          coalesce(e.owner_id::text, e.attempted_email, e.session_id::text) as user_key,
          (array_agg(e.owner_id order by e.last_seen_at desc) filter (where e.owner_id is not null))[1] as owner_id,
          (array_agg(e.session_id order by e.last_seen_at desc))[1] as session_id,
          (array_agg(op.full_name order by e.last_seen_at desc) filter (where op.full_name is not null))[1] as full_name,
          coalesce(
            (array_agg(op.email order by e.last_seen_at desc) filter (where op.email is not null))[1],
            (array_agg(e.attempted_email order by e.last_seen_at desc) filter (where e.attempted_email is not null))[1]
          ) as email,
          bool_or(e.is_new_owner) as is_new_owner,
          coalesce(sum(e.occurrence_count) filter (where e.kind = 'error'), 0)::int as error_count,
          max(e.last_seen_at) filter (where e.kind = 'error') as last_error_at,
          (array_agg(e.flow order by e.last_seen_at desc) filter (where e.kind = 'error'))[1] as last_flow,
          (array_agg(e.path order by e.last_seen_at desc) filter (where e.kind = 'error'))[1] as last_path,
          (array_agg(e.message order by e.last_seen_at desc) filter (where e.kind = 'error'))[1] as last_message,
          (array_agg(e.platform order by e.last_seen_at desc) filter (where e.kind = 'error'))[1] as last_platform
        from platform_issue_events e
        left join owner_profiles op on op.id = e.owner_id
        where e.created_at >= now() - interval '30 days'
        group by coalesce(e.owner_id::text, e.attempted_email, e.session_id::text)
        having count(*) filter (where e.kind = 'error') > 0
        order by max(e.last_seen_at) filter (where e.kind = 'error') desc
        limit 150
      ) x
    ),
    'recent', (
      select coalesce(json_agg(row_to_json(x) order by x.last_seen_at desc), '[]'::json)
      from (
        select
          e.id, e.created_at, e.last_seen_at, e.kind, e.owner_id, e.attempted_email, e.session_id,
          e.platform, e.path, e.flow, e.action, e.message, e.detail, e.is_new_owner, e.browser,
          e.occurrence_count, op.full_name, coalesce(op.email, e.attempted_email) as email
        from platform_issue_events e
        left join owner_profiles op on op.id = e.owner_id
        where e.kind = 'error' and e.created_at >= now() - interval '30 days'
        order by e.last_seen_at desc
        limit 200
      ) x
    )
  );
end;
$$;

revoke all on function public.rpc_platform_issues() from public, anon;
grant execute on function public.rpc_platform_issues() to authenticated;

create or replace function public.rpc_platform_issue_timeline(
  p_owner_id uuid,
  p_email text,
  p_session_id uuid
)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
begin
  if not public.is_platform_admin() then
    raise exception 'Not authorized';
  end if;
  if p_owner_id is null and clean_email is null and p_session_id is null then
    return '[]'::json;
  end if;

  return (
    select coalesce(json_agg(row_to_json(x) order by x.created_at asc), '[]'::json)
    from (
      select
        e.id, e.created_at, e.last_seen_at, e.kind, e.owner_id, e.attempted_email, e.session_id,
        e.platform, e.path, e.flow, e.action, e.message, e.detail, e.is_new_owner, e.browser,
        e.occurrence_count, op.full_name, coalesce(op.email, e.attempted_email) as email
      from platform_issue_events e
      left join owner_profiles op on op.id = e.owner_id
      where e.created_at >= now() - interval '30 days'
        and (
          (p_owner_id is not null and e.owner_id = p_owner_id)
          or (clean_email is not null and (e.attempted_email = clean_email or op.email = clean_email))
          or (p_owner_id is null and clean_email is null and p_session_id is not null and e.session_id = p_session_id)
        )
      order by e.created_at asc
      limit 200
    ) x
  );
end;
$$;

revoke all on function public.rpc_platform_issue_timeline(uuid, text, uuid) from public, anon;
grant execute on function public.rpc_platform_issue_timeline(uuid, text, uuid) to authenticated;
