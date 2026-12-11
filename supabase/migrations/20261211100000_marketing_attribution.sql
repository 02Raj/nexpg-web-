-- First-party Meta campaign attribution and shared admin lead imports.
alter table public.platform_visitors
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists fbclid text,
  add column if not exists attributed_at timestamptz;

alter table public.owner_profiles
  add column if not exists signup_utm_source text,
  add column if not exists signup_utm_medium text,
  add column if not exists signup_utm_campaign text,
  add column if not exists signup_fbclid text;

create table if not exists public.platform_meta_leads (
  id uuid primary key default gen_random_uuid(),
  external_id text not null unique,
  source text not null check (source in ('csv', 'manual', 'api')),
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  campaign text not null default '',
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  constraint platform_meta_leads_contact_check check (email <> '' or phone <> '')
);
create index if not exists platform_meta_leads_submitted_idx on public.platform_meta_leads(submitted_at desc);
alter table public.platform_meta_leads enable row level security;
drop policy if exists platform_meta_leads_admin on public.platform_meta_leads;
create policy platform_meta_leads_admin on public.platform_meta_leads
  for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
grant select, insert, update, delete on public.platform_meta_leads to authenticated;

create table if not exists public.platform_marketing_settings (
  id boolean primary key default true check (id),
  ad_spend_inr numeric(12,2) not null default 0 check (ad_spend_inr >= 0),
  updated_at timestamptz not null default now()
);
insert into public.platform_marketing_settings(id) values (true) on conflict do nothing;
alter table public.platform_marketing_settings enable row level security;
drop policy if exists platform_marketing_settings_admin on public.platform_marketing_settings;
create policy platform_marketing_settings_admin on public.platform_marketing_settings
  for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
grant select, update on public.platform_marketing_settings to authenticated;

create or replace function public.rpc_record_marketing_touch(
  p_visitor_id uuid, p_source text, p_medium text, p_campaign text, p_fbclid text
) returns void
language plpgsql security definer set search_path = public
as $$
begin
  if p_visitor_id is null or (nullif(p_source, '') is null and nullif(p_fbclid, '') is null) then return; end if;
  if auth.uid() is not null and public.is_platform_admin() then return; end if;
  -- Only a visitor recorded through consented first-party activity can receive attribution.
  update platform_visitors set
    utm_source = left(coalesce(nullif(p_source, ''), 'meta'), 100),
    utm_medium = left(nullif(p_medium, ''), 100),
    utm_campaign = left(nullif(p_campaign, ''), 200),
    fbclid = left(nullif(p_fbclid, ''), 500),
    attributed_at = now()
  where id = p_visitor_id and utm_source is null;
end;
$$;
revoke all on function public.rpc_record_marketing_touch(uuid,text,text,text,text) from public;
grant execute on function public.rpc_record_marketing_touch(uuid,text,text,text,text) to anon, authenticated;

create or replace function public.handle_new_owner()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.owner_profiles (
    id, email, full_name, phone, created_at,
    signup_utm_source, signup_utm_medium, signup_utm_campaign, signup_fbclid
  ) values (
    new.id, coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''),
    coalesce(new.created_at, now()),
    left(nullif(new.raw_user_meta_data ->> 'signup_utm_source', ''), 100),
    left(nullif(new.raw_user_meta_data ->> 'signup_utm_medium', ''), 100),
    left(nullif(new.raw_user_meta_data ->> 'signup_utm_campaign', ''), 200),
    left(nullif(new.raw_user_meta_data ->> 'signup_fbclid', ''), 500)
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(nullif(excluded.full_name, ''), owner_profiles.full_name),
    phone = coalesce(nullif(excluded.phone, ''), owner_profiles.phone),
    updated_at = now();
  return new;
end;
$$;

-- Google OAuth can create a profile before the browser returns from Meta. Only attach
-- attribution to a newly created account; an older owner clicking an ad is not a signup.
create or replace function public.rpc_claim_signup_attribution(
  p_source text, p_medium text, p_campaign text, p_fbclid text, p_landed_at timestamptz
) returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  if nullif(p_source, '') is null and nullif(p_fbclid, '') is null then return; end if;
  update owner_profiles set
    signup_utm_source = left(coalesce(nullif(p_source, ''), 'meta'), 100),
    signup_utm_medium = left(nullif(p_medium, ''), 100),
    signup_utm_campaign = left(nullif(p_campaign, ''), 200),
    signup_fbclid = left(nullif(p_fbclid, ''), 500)
  where id = auth.uid() and signup_utm_source is null
    and created_at >= now() - interval '10 minutes'
    and p_landed_at is not null and created_at >= p_landed_at - interval '1 minute';
end;
$$;
revoke all on function public.rpc_claim_signup_attribution(text,text,text,text,timestamptz) from public, anon;
grant execute on function public.rpc_claim_signup_attribution(text,text,text,text,timestamptz) to authenticated;

create or replace function public.rpc_platform_marketing_funnel()
returns json language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_platform_admin() then raise exception 'Not authorized'; end if;
  return json_build_object(
    'ad_visitors', (select count(*) from platform_visitors where fbclid is not null or (lower(coalesce(utm_source, '')) in ('meta','facebook','instagram') and lower(coalesce(utm_medium, '')) in ('paid','paid_social','cpc','ads','lead_ad'))),
    'ad_visitors_7d', (select count(*) from platform_visitors where attributed_at >= now() - interval '7 days' and (fbclid is not null or (lower(coalesce(utm_source, '')) in ('meta','facebook','instagram') and lower(coalesce(utm_medium, '')) in ('paid','paid_social','cpc','ads','lead_ad')))),
    'ad_owners', (select count(*) from owner_profiles where signup_fbclid is not null or (lower(coalesce(signup_utm_source, '')) in ('meta','facebook','instagram') and lower(coalesce(signup_utm_medium, '')) in ('paid','paid_social','cpc','ads','lead_ad'))),
    'ad_owners_7d', (select count(*) from owner_profiles where created_at >= now() - interval '7 days' and (signup_fbclid is not null or (lower(coalesce(signup_utm_source, '')) in ('meta','facebook','instagram') and lower(coalesce(signup_utm_medium, '')) in ('paid','paid_social','cpc','ads','lead_ad')))),
    'ad_owner_rows', (
      select coalesce(json_agg(row_to_json(x) order by x.created_at desc), '[]'::json) from (
        select id, full_name, email, created_at, signup_utm_source, signup_utm_campaign
        from owner_profiles
        where signup_fbclid is not null or (lower(coalesce(signup_utm_source, '')) in ('meta','facebook','instagram') and lower(coalesce(signup_utm_medium, '')) in ('paid','paid_social','cpc','ads','lead_ad'))
        order by created_at desc limit 50
      ) x
    )
  );
end;
$$;
revoke all on function public.rpc_platform_marketing_funnel() from public, anon;
grant execute on function public.rpc_platform_marketing_funnel() to authenticated;
