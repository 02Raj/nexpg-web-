create or replace function public.rpc_platform_delete_owner(p_owner_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Not authorized';
  end if;

  if p_owner_id is null then
    raise exception 'Owner id is required';
  end if;

  if p_owner_id = auth.uid() then
    raise exception 'Cannot delete your own admin account';
  end if;

  delete from auth.users where id = p_owner_id;

  if not found then
    raise exception 'Owner not found';
  end if;
end;
$$;

grant execute on function public.rpc_platform_delete_owner(uuid) to authenticated;
