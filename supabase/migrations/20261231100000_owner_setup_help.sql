-- Owners who signed up with Google never gave a phone, so the only way to reach them was email.
-- Let a signed-in owner save their WhatsApp number and ask for help adding tenants, so the
-- platform admin can message them from the owners page.

alter table public.owner_profiles
  add column if not exists setup_help_requested_at timestamptz;

create or replace function public.rpc_request_setup_help(p_phone text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if auth.uid() is null then
    raise exception 'Sign in first';
  end if;
  if length(v_phone) = 12 and left(v_phone, 2) = '91' then
    v_phone := right(v_phone, 10);
  elsif length(v_phone) = 11 and left(v_phone, 1) = '0' then
    v_phone := right(v_phone, 10);
  end if;
  if v_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'Enter a valid 10-digit mobile number';
  end if;

  update public.owner_profiles
     set phone = v_phone,
         setup_help_requested_at = now(),
         updated_at = now()
   where id = auth.uid();
end;
$$;

revoke all on function public.rpc_request_setup_help(text) from public;
grant execute on function public.rpc_request_setup_help(text) to authenticated;

-- ── Edit rooms after setup ──
-- Owners asked "how do I rename a room / reduce beds / number rooms 101-106, 201-206?". There was no way,
-- so a mistake at setup blocked adding tenants. A bed that ever had a tenant or guest is kept for history.

create or replace function public.nexpg_bed_in_use(p_bed_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.pg_beds b where b.id = p_bed_id and b.status = 'occupied')
      or exists (select 1 from public.tenants t where t.bed_id = p_bed_id)
      or exists (select 1 from public.guest_stays g where g.bed_id = p_bed_id);
$$;

create or replace function public.rpc_rename_room(p_room_id uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  v_name text := trim(coalesce(p_name, ''));
  v_building uuid;
begin
  if char_length(v_name) not between 1 and 40 then
    raise exception 'Room name must be 1 to 40 characters';
  end if;
  select building_id into v_building from public.pg_rooms where id = p_room_id and owner_id = uid;
  if not found then
    raise exception 'Room not found';
  end if;
  if exists (
    select 1 from public.pg_rooms
     where building_id = v_building and id <> p_room_id and lower(trim(name)) = lower(v_name)
  ) then
    raise exception 'Another room is already called %', v_name;
  end if;
  update public.pg_rooms set name = v_name where id = p_room_id;
end;
$$;

create or replace function public.rpc_set_room_beds(p_room_id uuid, p_bed_count integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
  v_room public.pg_rooms%rowtype;
  v_current integer;
  v_label text;
  v_bed record;
  labels text[] := array['A','B','C','D','E','F','G','H'];
begin
  if p_bed_count < 1 or p_bed_count > 8 then
    raise exception 'Beds per room must be 1–8';
  end if;
  select * into v_room from public.pg_rooms where id = p_room_id and owner_id = uid;
  if not found then
    raise exception 'Room not found';
  end if;

  select count(*) into v_current from public.pg_beds where room_id = p_room_id;

  if p_bed_count > v_current then
    foreach v_label in array labels loop
      exit when v_current >= p_bed_count;
      if not exists (select 1 from public.pg_beds where room_id = p_room_id and label = v_label) then
        insert into public.pg_beds (owner_id, building_id, room_id, label, status)
        values (uid, v_room.building_id, p_room_id, v_label, 'empty');
        v_current := v_current + 1;
      end if;
    end loop;
  elsif p_bed_count < v_current then
    -- Remove free beds from the end (H, G, …); never a bed with a tenant or guest, now or before.
    for v_bed in
      select id from public.pg_beds where room_id = p_room_id order by label desc
    loop
      exit when v_current <= p_bed_count;
      if not public.nexpg_bed_in_use(v_bed.id) then
        delete from public.pg_beds where id = v_bed.id;
        v_current := v_current - 1;
      end if;
    end loop;
    if v_current > p_bed_count then
      raise exception 'Only % bed(s) can stay: the others have, or had, a tenant. Move or vacate the tenant first.', v_current;
    end if;
  end if;

  return v_current;
end;
$$;

create or replace function public.rpc_delete_room(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := public.nexpg_assert_owner();
begin
  perform 1 from public.pg_rooms where id = p_room_id and owner_id = uid;
  if not found then
    raise exception 'Room not found';
  end if;
  if exists (select 1 from public.pg_beds b where b.room_id = p_room_id and public.nexpg_bed_in_use(b.id)) then
    raise exception 'This room has, or had, a tenant. Vacate or move them first; past tenants keep the room in their history.';
  end if;
  delete from public.pg_rooms where id = p_room_id;
end;
$$;

revoke all on function public.nexpg_bed_in_use(uuid) from public;
revoke all on function public.rpc_rename_room(uuid, text) from public;
revoke all on function public.rpc_set_room_beds(uuid, integer) from public;
revoke all on function public.rpc_delete_room(uuid) from public;
grant execute on function public.rpc_rename_room(uuid, text) to authenticated;
grant execute on function public.rpc_set_room_beds(uuid, integer) to authenticated;
grant execute on function public.rpc_delete_room(uuid) to authenticated;
