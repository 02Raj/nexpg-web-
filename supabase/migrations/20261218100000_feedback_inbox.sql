-- Owner feedback becomes a small issue tracker:
--   * admin: status (new → in progress → resolved / won't fix / archived), priority,
--     a reply the owner sees, and an internal note the owner never sees;
--   * owner: sees their own feedback with status and the team's reply.
-- Backward compatible: old clients still insert status 'new'; 'read' stays valid.

alter table public.user_feedback
  add column if not exists priority text not null default 'normal',
  add column if not exists admin_reply text,
  add column if not exists admin_note text,
  add column if not exists replied_at timestamptz,
  add column if not exists reply_seen_at timestamptz,
  add column if not exists resolved_at timestamptz,
  add column if not exists page_path text,
  add column if not exists app_version text,
  add column if not exists updated_at timestamptz not null default now();

alter table public.user_feedback drop constraint if exists user_feedback_status_check;
alter table public.user_feedback add constraint user_feedback_status_check
  check (status in ('new', 'read', 'in_progress', 'resolved', 'wont_fix', 'archived'));

alter table public.user_feedback drop constraint if exists user_feedback_priority_check;
alter table public.user_feedback add constraint user_feedback_priority_check
  check (priority in ('low', 'normal', 'high'));

alter table public.user_feedback drop constraint if exists user_feedback_reply_len;
alter table public.user_feedback add constraint user_feedback_reply_len
  check (admin_reply is null or char_length(admin_reply) <= 1000);

alter table public.user_feedback drop constraint if exists user_feedback_note_len;
alter table public.user_feedback add constraint user_feedback_note_len
  check (admin_note is null or char_length(admin_note) <= 1000);

alter table public.user_feedback drop constraint if exists user_feedback_context_len;
alter table public.user_feedback add constraint user_feedback_context_len
  check (
    (page_path is null or char_length(page_path) <= 160)
    and (app_version is null or char_length(app_version) <= 40)
  );

-- "Read" meant someone looked at it; treat it as being worked on.
update public.user_feedback set status = 'in_progress' where status = 'read';

create index if not exists user_feedback_owner_idx on public.user_feedback (owner_id, created_at desc);

-- Caretakers can open the feedback page too: accept any property the sender
-- owns or works at (previously only the owner's own properties were accepted).
create or replace function public.user_feedback_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.owner_id is distinct from auth.uid() then
    raise exception 'Not allowed';
  end if;

  select op.email into new.owner_email
  from public.owner_profiles op
  where op.id = new.owner_id;

  if new.owner_email is null then
    select u.email into new.owner_email from auth.users u where u.id = new.owner_id;
  end if;

  if new.building_id is not null and new.building_id not in (select public.nexpg_actor_building_ids()) then
    new.building_id := null;
  end if;

  -- Admin-only fields cannot be set by the sender.
  new.status := 'new';
  new.priority := 'normal';
  new.admin_reply := null;
  new.admin_note := null;
  new.replied_at := null;
  new.reply_seen_at := null;
  new.resolved_at := null;
  new.page_path := left(nullif(trim(coalesce(new.page_path, '')), ''), 160);
  new.app_version := left(nullif(trim(coalesce(new.app_version, '')), ''), 40);
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------

create or replace function public.rpc_platform_feedback_list()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Not authorized';
  end if;

  return (
    select coalesce(json_agg(row_to_json(f) order by f.created_at desc), '[]'::json)
    from (
      select
        fb.id, fb.owner_id, fb.owner_email, fb.building_id, fb.kind, fb.message, fb.app_source,
        fb.status, fb.priority, fb.admin_reply, fb.admin_note, fb.replied_at, fb.reply_seen_at,
        fb.resolved_at, fb.page_path, fb.app_version, fb.created_at, fb.updated_at,
        op.full_name as owner_name,
        op.created_at as owner_since,
        b.name as building_name,
        b.city as building_city,
        (select count(*) from public.pg_buildings ob where ob.owner_id = fb.owner_id)::int as owner_buildings,
        (select count(*) from public.tenants t where t.owner_id = fb.owner_id and t.status = 'active')::int as owner_active_tenants,
        (select count(*) from public.user_feedback o where o.owner_id = fb.owner_id)::int as owner_feedback_count
      from public.user_feedback fb
      left join public.owner_profiles op on op.id = fb.owner_id
      left join public.pg_buildings b on b.id = fb.building_id
      order by fb.created_at desc
      limit 1000
    ) f
  );
end;
$$;

revoke all on function public.rpc_platform_feedback_list() from public, anon;
grant execute on function public.rpc_platform_feedback_list() to authenticated;

-- Any argument left null is unchanged. Pass '' to clear the reply or note.
create or replace function public.rpc_platform_update_feedback(
  p_id uuid,
  p_status text default null,
  p_priority text default null,
  p_reply text default null,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  fb public.user_feedback%rowtype;
  v_reply text;
begin
  if not public.is_platform_admin() then
    raise exception 'Not authorized';
  end if;

  select * into fb from public.user_feedback where id = p_id for update;
  if fb.id is null then
    raise exception 'Feedback not found';
  end if;

  if p_status is not null and p_status not in ('new', 'in_progress', 'resolved', 'wont_fix', 'archived') then
    raise exception 'Unknown status';
  end if;
  if p_priority is not null and p_priority not in ('low', 'normal', 'high') then
    raise exception 'Unknown priority';
  end if;

  v_reply := case when p_reply is null then fb.admin_reply else nullif(trim(p_reply), '') end;

  update public.user_feedback
  set status = coalesce(p_status, status),
      priority = coalesce(p_priority, priority),
      admin_reply = v_reply,
      admin_note = case when p_note is null then admin_note else nullif(trim(p_note), '') end,
      -- A changed reply is new for the owner again.
      replied_at = case
        when v_reply is null then null
        when v_reply is distinct from fb.admin_reply then now()
        else replied_at
      end,
      reply_seen_at = case when v_reply is distinct from fb.admin_reply then null else reply_seen_at end,
      resolved_at = case
        when coalesce(p_status, status) in ('resolved', 'wont_fix') then coalesce(resolved_at, now())
        else null
      end,
      updated_at = now()
  where id = p_id;
end;
$$;

revoke all on function public.rpc_platform_update_feedback(uuid, text, text, text, text) from public, anon;
grant execute on function public.rpc_platform_update_feedback(uuid, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Owner (or caretaker): own feedback, without the internal note
-- ---------------------------------------------------------------------------

create or replace function public.rpc_my_feedback()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(json_agg(row_to_json(f) order by f.created_at desc), '[]'::json)
  from (
    select id, kind, message, app_source, status, admin_reply, replied_at, reply_seen_at, resolved_at, created_at
    from public.user_feedback
    where owner_id = auth.uid()
    order by created_at desc
    limit 50
  ) f;
$$;

revoke all on function public.rpc_my_feedback() from public, anon;
grant execute on function public.rpc_my_feedback() to authenticated;

create or replace function public.rpc_mark_feedback_replies_seen()
returns void
language sql
security definer
set search_path = public
as $$
  update public.user_feedback
  set reply_seen_at = now()
  where owner_id = auth.uid() and admin_reply is not null and reply_seen_at is null;
$$;

revoke all on function public.rpc_mark_feedback_replies_seen() from public, anon;
grant execute on function public.rpc_mark_feedback_replies_seen() to authenticated;
