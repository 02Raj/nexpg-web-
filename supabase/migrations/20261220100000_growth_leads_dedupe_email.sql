-- Growth leads: stop duplicates, allow email-only leads, track where an email came from.
--
-- What this does:
--   1. phone becomes optional (a lead can have only an email).
--   2. phone_key = last 10 digits of phone (generated), place_cid / website / email_source / email_checked_at / do_not_contact.
--   3. Clears emails that the old scraper invented (stay.<slug>@gmail.com, contact@<domain>, <owner>.<slug>@gmail.com).
--   4. Deletes the old fake "curated hub" leads (source google_maps_hub) that were never contacted.
--   5. Deletes duplicate leads that were never contacted, keeping the best row per phone.
--   6. Unique indexes on phone_key and place_cid so the same PG can't be inserted twice.
--   7. growth_lead_city_cursor: remembers which search/page each city reached, so the next
--      scrape of the same city asks Google for different results.

alter table public.growth_leads alter column phone drop not null;

-- From 0014_growth_leads_email.sql, repeated here because some databases never ran it.
alter table public.growth_leads
  add column if not exists email text,
  add column if not exists email_body text;

alter table public.growth_leads
  add column if not exists phone_key text
    generated always as (nullif(right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10), '')) stored,
  add column if not exists place_cid text,
  add column if not exists website text,
  add column if not exists email_source text,
  add column if not exists email_checked_at timestamptz,
  add column if not exists do_not_contact boolean not null default false;

-- 3. Invented emails from the old scraper are not real addresses: remove them.
update public.growth_leads
   set email = null
 where email is not null
   and email_source is null
   and source in ('google_maps_serper', 'google_maps_hub')
   and (
     email ~* '^stay\.[a-z0-9]*@gmail\.com$'
     or email ~* '^contact@'
     or (source = 'google_maps_hub' and email ~* '^[a-z]+\.[a-z0-9]{1,15}@gmail\.com$')
   );

-- 4. Old fallback leads were made-up names and numbers.
delete from public.growth_leads
 where source = 'google_maps_hub'
   and status = 'new'
   and last_contacted_at is null;

-- 5. Duplicates: keep one row per phone (prefer the one you already worked on, then the oldest).
with ranked as (
  select id,
         status,
         last_contacted_at,
         row_number() over (
           partition by phone_key
           order by (status <> 'new') desc,
                    (last_contacted_at is not null) desc,
                    created_at asc
         ) as rn
    from public.growth_leads
   where phone_key is not null
)
delete from public.growth_leads g
 using ranked r
 where g.id = r.id
   and r.rn > 1
   and r.status = 'new'
   and r.last_contacted_at is null;

-- Any duplicates left were both contacted: keep them, but only the first keeps a phone_key slot.
-- (phone_key is generated, so we move the extra copy's phone into notes instead.)
with ranked as (
  select id,
         row_number() over (
           partition by phone_key
           order by (status <> 'new') desc, (last_contacted_at is not null) desc, created_at asc
         ) as rn
    from public.growth_leads
   where phone_key is not null
)
update public.growth_leads g
   set notes = trim(both ' |' from coalesce(g.notes, '') || ' | Duplicate phone ' || g.phone),
       phone = null
  from ranked r
 where g.id = r.id
   and r.rn > 1;

create unique index if not exists growth_leads_phone_key_uq
  on public.growth_leads (phone_key);

create unique index if not exists growth_leads_place_cid_uq
  on public.growth_leads (place_cid);

create index if not exists growth_leads_email_lower_idx
  on public.growth_leads (lower(email));

create index if not exists growth_leads_city_lower_idx
  on public.growth_leads (lower(city));

-- 7. Per-city scrape cursor.
create table if not exists public.growth_lead_city_cursor (
  city_key text primary key,
  city text not null,
  localities text[] not null default '{}',
  step integer not null default 0,
  exhausted boolean not null default false,
  runs integer not null default 0,
  last_run_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.growth_lead_city_cursor enable row level security;

drop policy if exists growth_lead_city_cursor_admin on public.growth_lead_city_cursor;
create policy growth_lead_city_cursor_admin on public.growth_lead_city_cursor
  for all
  using (public.is_platform_admin())
  with check (public.is_platform_admin());
