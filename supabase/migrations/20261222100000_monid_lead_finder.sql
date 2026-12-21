-- Monid Lead Finder: an independent lead module. It never writes to growth_leads.
-- Tables: monid_search_jobs, monid_leads, monid_api_calls, monid_settings. Platform admins only.

create table if not exists public.monid_search_jobs (
  id uuid primary key default gen_random_uuid(),
  created_by uuid default auth.uid(),
  created_by_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finished_at timestamptz,
  filters jsonb not null,
  result_limit integer not null check (result_limit in (10, 25, 50, 100)),
  status text not null default 'running'
    check (status in ('running', 'completed', 'cancelled', 'failed', 'limit_reached')),
  phase text not null default 'discover' check (phase in ('discover', 'enrich_home', 'enrich_contact', 'finalize', 'done')),
  -- Real counters: queries_done, discovered, duplicates, irrelevant, sites_read, sites_failed, parked, premium, potential, basic, no_contact
  progress jsonb not null default '{}'::jsonb,
  -- Working state between steps: query plan, candidates, per-host page extracts, pending async run
  cursor jsonb not null default '{}'::jsonb,
  cap_usd numeric(10, 5) not null,
  max_calls integer not null,
  calls_used integer not null default 0,
  actual_cost_usd numeric(12, 6) not null default 0,
  step_lock_until timestamptz,
  error text
);

create index if not exists monid_search_jobs_created_idx on public.monid_search_jobs (created_at desc);
-- One running search at a time (duplicate-request protection).
create unique index if not exists monid_search_jobs_one_running on public.monid_search_jobs ((true)) where status = 'running';

create table if not exists public.monid_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  job_id uuid references public.monid_search_jobs (id) on delete set null,
  business_name text not null,
  category text,
  state text,
  city text,
  locality text,
  address text,
  phone_e164 text,
  phone_key text,
  email text,
  emails text[] not null default '{}',
  email_source_url text,
  -- 'published_on_website' = a wa.me link or a number labelled WhatsApp on the business's own site.
  -- 'confirmed_by_admin' = an admin checked manually. Neither means the number is verified as registered.
  whatsapp_status text not null default 'not_found'
    check (whatsapp_status in ('published_on_website', 'confirmed_by_admin', 'not_found')),
  whatsapp_number text,
  whatsapp_source_url text,
  whatsapp_matches_listing boolean,
  website text,
  site_status text check (site_status in ('read', 'fetch_failed', 'parked', 'aggregator', 'no_website')),
  maps_url text,
  place_id text,
  cid text,
  rating numeric(3, 2),
  review_count integer,
  tier text not null check (tier in ('premium', 'potential', 'basic', 'no_contact')),
  in_growth_leads boolean not null default false,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'interested', 'follow_up', 'demo_scheduled', 'signed_up', 'not_interested', 'invalid_contact')),
  notes text,
  follow_up_on date,
  last_contacted_at timestamptz
);

-- A Google place is one branch: dedupe on place identity only, so chains with shared email/phone keep each branch.
create unique index if not exists monid_leads_place_id_key on public.monid_leads (place_id) where place_id is not null;
create unique index if not exists monid_leads_cid_key on public.monid_leads (cid) where cid is not null;
create index if not exists monid_leads_tier_idx on public.monid_leads (tier, created_at desc);
create index if not exists monid_leads_phone_key_idx on public.monid_leads (phone_key);
create index if not exists monid_leads_email_idx on public.monid_leads (lower(email));
create index if not exists monid_leads_city_idx on public.monid_leads (lower(city));

create table if not exists public.monid_api_calls (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  job_id uuid references public.monid_search_jobs (id) on delete set null,
  provider text not null,
  endpoint text not null,
  run_id text,
  http_status integer,
  run_status text,
  provider_http_status integer,
  estimated_cost_usd numeric(12, 6) not null default 0,
  cost_usd numeric(12, 6) not null default 0,
  result_count integer,
  duration_ms integer,
  error_code text
);

create index if not exists monid_api_calls_created_idx on public.monid_api_calls (created_at desc);
create index if not exists monid_api_calls_job_idx on public.monid_api_calls (job_id);

create table if not exists public.monid_settings (
  id boolean primary key default true check (id),
  per_search_cap_usd numeric(10, 5) not null default 0.01,
  daily_cap_usd numeric(10, 5) not null default 0.10,
  max_calls_per_search integer not null default 40,
  updated_at timestamptz not null default now()
);
insert into public.monid_settings (id) values (true) on conflict (id) do nothing;

alter table public.monid_search_jobs enable row level security;
alter table public.monid_leads enable row level security;
alter table public.monid_api_calls enable row level security;
alter table public.monid_settings enable row level security;

drop policy if exists monid_search_jobs_admin on public.monid_search_jobs;
create policy monid_search_jobs_admin on public.monid_search_jobs
  for all using (public.is_platform_admin()) with check (public.is_platform_admin());

drop policy if exists monid_leads_admin on public.monid_leads;
create policy monid_leads_admin on public.monid_leads
  for all using (public.is_platform_admin()) with check (public.is_platform_admin());

drop policy if exists monid_api_calls_admin on public.monid_api_calls;
create policy monid_api_calls_admin on public.monid_api_calls
  for all using (public.is_platform_admin()) with check (public.is_platform_admin());

drop policy if exists monid_settings_admin on public.monid_settings;
create policy monid_settings_admin on public.monid_settings
  for all using (public.is_platform_admin()) with check (public.is_platform_admin());
