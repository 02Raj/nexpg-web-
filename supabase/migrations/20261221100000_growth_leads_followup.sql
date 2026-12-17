-- Growth leads follow-up cadence: first message, follow-up after 3 days, last one after 7 more.
-- touch_count = messages sent so far; next_follow_up_on = when the next one is due (null = no more).

alter table public.growth_leads
  add column if not exists touch_count integer not null default 0,
  add column if not exists next_follow_up_on date;

-- Leads already contacted once: schedule their first follow-up.
update public.growth_leads
   set touch_count = 1,
       next_follow_up_on = (last_contacted_at at time zone 'Asia/Kolkata')::date + 3
 where touch_count = 0
   and last_contacted_at is not null
   and status in ('contacted', 'interested');

create index if not exists growth_leads_next_follow_up_idx
  on public.growth_leads (next_follow_up_on)
  where next_follow_up_on is not null;
