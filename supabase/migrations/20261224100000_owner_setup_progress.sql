-- Owner list: show exactly where each owner stopped (beds, bills) and when the account was last
-- active. Uses sign-ins and the owner's own records, so it does not depend on optional analytics.

create or replace function public.rpc_platform_list_owners()
returns json
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'Not authorized';
  end if;

  return (
    select coalesce(json_agg(row_to_json(x) order by x.created_at desc), '[]'::json)
    from (
      select
        op.id,
        op.email,
        op.full_name,
        op.phone,
        op.is_active,
        op.created_at,
        op.deactivated_at,
        (select count(*)::int from pg_buildings b where b.owner_id = op.id) as building_count,
        (select count(*)::int from pg_beds b where b.owner_id = op.id) as bed_count,
        (select count(*)::int from tenants t where t.owner_id = op.id and t.status = 'active') as active_tenant_count,
        (select count(*)::int from monthly_invoices i where i.owner_id = op.id) as invoice_count,
        (select u.last_sign_in_at from auth.users u where u.id = op.id) as last_sign_in_at,
        greatest(
          (select max(b.created_at) from pg_buildings b where b.owner_id = op.id),
          (select max(r.created_at) from pg_rooms r where r.owner_id = op.id),
          (select max(t.created_at) from tenants t where t.owner_id = op.id),
          (select max(i.created_at) from monthly_invoices i where i.owner_id = op.id)
        ) as last_record_at,
        (
          select a.status
          from apk_download_requests a
          where a.owner_id = op.id
          order by a.requested_at desc
          limit 1
        ) as latest_apk_status,
        (
          select coalesce(json_agg(row_to_json(b) order by b.created_at), '[]'::json)
          from (
            select pb.id, pb.name, pb.city, pb.state, pb.address, pb.created_at
            from pg_buildings pb
            where pb.owner_id = op.id
          ) b
        ) as properties
      from owner_profiles op
    ) x
  );
end;
$$;

revoke all on function public.rpc_platform_list_owners() from public, anon;
grant execute on function public.rpc_platform_list_owners() to authenticated;
