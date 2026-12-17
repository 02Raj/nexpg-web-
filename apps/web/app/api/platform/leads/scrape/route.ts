import {
  buildScrapePlan,
  cityKey,
  cleanPgTitle,
  extractArea,
  extractEmails,
  isLikelyMobile,
  nameCityKey,
  phoneKey,
  titleCaseCity,
} from '@/lib/lead-contacts';
import { findLeadEmail, suggestPgLocalities } from '@/lib/lead-enrich';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import {
  generatePersonalizedLeadEmail,
  generatePersonalizedLeadPitch,
} from '@/lib/rapidrouter';
import { hasSerperKey, searchSerperPlaces, type SerperPlace } from '@/lib/serper';
import { createClient } from '@/lib/supabase/server';
import type { GrowthLead } from '@nexpg/shared';
import { NextResponse } from 'next/server';

export const maxDuration = 60;

/** Serper /places calls per click. ~10 listings each. */
const MAX_PLACE_CALLS = 5;
/** Serper /search calls per click for finding emails. */
const MAX_EMAIL_SEARCHES = 8;
const ENRICH_BUDGET_MS = 28_000;

type Candidate = {
  name: string;
  phone: string | null;
  website: string | null;
  place_cid: string | null;
  city: string;
  area: string | null;
  notes: string | null;
  email: string | null;
  email_source: GrowthLead['email_source'];
};

async function mapLimit<T>(items: T[], limit: number, fn: (item: T) => Promise<void>) {
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const item = items[i++];
      await fn(item);
    }
  });
  await Promise.all(workers);
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || !isPlatformAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    city?: string;
    generatePitches?: boolean;
    findEmails?: boolean;
    target?: number;
    restart?: boolean;
  };

  const rawCity = (body.city ?? '').trim().replace(/\s+/g, ' ');
  if (rawCity.length < 2 || rawCity.length > 60) {
    return NextResponse.json({ error: 'Enter a city name' }, { status: 400 });
  }
  if (!hasSerperKey()) {
    return NextResponse.json(
      { error: 'SERPER_API_KEY is not set, so live Google listings cannot be fetched.' },
      { status: 424 }
    );
  }

  const city = titleCaseCity(rawCity);
  const key = cityKey(rawCity);
  const target = Math.min(Math.max(Number(body.target) || 10, 1), 25);

  // ── 1. Where did the last scrape of this city stop? ──
  const { data: cursorRow, error: cursorError } = await supabase
    .from('growth_lead_city_cursor')
    .select('*')
    .eq('city_key', key)
    .maybeSingle();

  if (cursorError) {
    console.error('[api/platform/leads/scrape] cursor read failed:', cursorError);
    return NextResponse.json(
      { error: 'Lead tables are not up to date. Apply migration 20261220100000_growth_leads_dedupe_email.sql.' },
      { status: 500 }
    );
  }

  let localities = cursorRow?.localities ?? [];
  if (!cursorRow || localities.length === 0) {
    localities = await suggestPgLocalities(city);
  }
  const plan = buildScrapePlan(city, localities);
  let step = body.restart ? 0 : Math.min(cursorRow?.step ?? 0, plan.length);

  // ── 2. What we already have, so nothing is inserted twice ──
  const { data: cityRows } = await supabase
    .from('growth_leads')
    .select('name, city, phone_key, place_cid')
    .ilike('city', city);

  const seenPhones = new Set<string>();
  const seenCids = new Set<string>();
  const seenNames = new Set<string>();
  for (const r of cityRows ?? []) {
    if (r.phone_key) seenPhones.add(r.phone_key);
    if (r.place_cid) seenCids.add(r.place_cid);
    seenNames.add(nameCityKey(r.name, r.city));
  }

  const fresh: Candidate[] = [];
  let duplicates = 0;
  let noContact = 0;
  let placeCalls = 0;
  let listingsSeen = 0;

  while (fresh.length < target && step < plan.length && placeCalls < MAX_PLACE_CALLS) {
    const { query, page } = plan[step];
    step += 1;
    placeCalls += 1;
    let places: SerperPlace[] = [];
    try {
      places = await searchSerperPlaces(query, page);
    } catch (err) {
      console.error('[api/platform/leads/scrape] serper places failed:', err);
      if (placeCalls === 1) {
        return NextResponse.json({ error: 'Google listings could not be fetched (Serper). Try again in a minute.' }, { status: 424 });
      }
      break;
    }
    listingsSeen += places.length;

    // A phone/cid may already exist under another city spelling: check those globally.
    const pagePhones = places.map((p) => phoneKey(p.phoneNumber)).filter((p): p is string => !!p && !seenPhones.has(p));
    const pageCids = places.map((p) => p.cid).filter((c): c is string => !!c && /^\d+$/.test(c) && !seenCids.has(c));
    if (pagePhones.length > 0 || pageCids.length > 0) {
      const filters = [
        pagePhones.length ? `phone_key.in.(${pagePhones.join(',')})` : null,
        pageCids.length ? `place_cid.in.(${pageCids.join(',')})` : null,
      ].filter(Boolean);
      const { data: existing } = await supabase
        .from('growth_leads')
        .select('phone_key, place_cid')
        .or(filters.join(','));
      for (const r of existing ?? []) {
        if (r.phone_key) seenPhones.add(r.phone_key);
        if (r.place_cid) seenCids.add(r.place_cid);
      }
    }

    for (const place of places) {
      const name = cleanPgTitle(place.title);
      const phone = phoneKey(place.phoneNumber);
      const cid = place.cid && /^\d+$/.test(place.cid) ? place.cid : null;
      const nk = nameCityKey(name, city);
      if ((phone && seenPhones.has(phone)) || (cid && seenCids.has(cid)) || seenNames.has(nk)) {
        duplicates += 1;
        continue;
      }
      if (!phone && !place.website) {
        noContact += 1;
        continue;
      }
      if (phone) seenPhones.add(phone);
      if (cid) seenCids.add(cid);
      seenNames.add(nk);

      const notesParts: string[] = [];
      if (place.rating) notesParts.push(`⭐ ${place.rating} (${place.ratingCount ?? 0} reviews)`);
      if (place.category) notesParts.push(place.category);
      if (place.address) notesParts.push(place.address);

      fresh.push({
        name,
        phone,
        website: place.website ?? null,
        place_cid: cid,
        city,
        area: extractArea(place.address, city),
        notes: notesParts.join(' | ') || null,
        // Rare, but some listings show the email right in the title/address.
        email: extractEmails(`${place.title} ${place.address ?? ''}`)[0] ?? null,
        email_source: null,
      });
    }
  }

  const exhausted = step >= plan.length;
  await supabase.from('growth_lead_city_cursor').upsert(
    {
      city_key: key,
      city,
      localities,
      step,
      exhausted,
      runs: (cursorRow?.runs ?? 0) + 1,
      last_run_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'city_key' }
  );

  // ── 3. Find real emails: website first, then a Google search (budgeted) ──
  for (const c of fresh) if (c.email) c.email_source = 'maps';
  let searchesLeft = body.findEmails === false ? 0 : MAX_EMAIL_SEARCHES;
  const enrichDeadline = Date.now() + ENRICH_BUDGET_MS;
  if (body.findEmails !== false) {
    await mapLimit(
      fresh.filter((c) => !c.email),
      5,
      async (c) => {
        if (Date.now() > enrichDeadline) return;
        const allowSearch = searchesLeft > 0;
        if (allowSearch) searchesLeft -= 1;
        const found = await findLeadEmail(c, { allowSearch });
        if (found.email) {
          c.email = found.email;
          c.email_source = found.source;
        }
      }
    );
  }

  const usable = fresh.filter((c) => c.phone || c.email);
  noContact += fresh.length - usable.length;

  // ── 4. Draft messages only for the channels the lead actually has ──
  const rows = await Promise.all(
    usable.map(async (c) => {
      let aiPitch: string | null = null;
      let emailBody: string | null = null;
      if (body.generatePitches !== false) {
        const info = { name: c.name, ownerName: null, city: c.city, area: c.area ?? undefined };
        const [pitch, mail] = await Promise.all([
          isLikelyMobile(c.phone) ? generatePersonalizedLeadPitch(info).catch(() => null) : Promise.resolve(null),
          c.email ? generatePersonalizedLeadEmail(info).catch(() => null) : Promise.resolve(null),
        ]);
        aiPitch = pitch;
        emailBody = mail ? `Subject: ${mail.subject}\n\n${mail.body}` : null;
      }
      return {
        name: c.name,
        owner_name: null,
        phone: c.phone,
        email: c.email,
        email_source: c.email_source,
        email_checked_at: body.findEmails === false ? null : new Date().toISOString(),
        website: c.website,
        place_cid: c.place_cid,
        city: c.city,
        area: c.area,
        source: 'google_maps_serper',
        status: 'new' as const,
        ai_pitch: aiPitch,
        email_body: emailBody,
        notes: c.notes,
      };
    })
  );

  // ── 5. Insert one by one: a unique-index clash (race / other spelling) is just a duplicate ──
  const inserted: GrowthLead[] = [];
  for (const row of rows) {
    const { data, error } = await supabase.from('growth_leads').insert(row).select('*').single();
    if (error) {
      if (error.code === '23505') {
        duplicates += 1;
        continue;
      }
      console.error('[api/platform/leads/scrape] insert failed:', error);
      if (inserted.length === 0) {
        return NextResponse.json({ error: 'Could not save leads' }, { status: 500 });
      }
      break;
    }
    inserted.push(data as GrowthLead);
  }

  const withEmail = inserted.filter((l) => l.email).length;
  const withPhone = inserted.filter((l) => l.phone).length;
  const message =
    inserted.length > 0
      ? `${inserted.length} new leads for ${city}: ${withPhone} with phone, ${withEmail} with email. ${duplicates} duplicates skipped.`
      : exhausted
        ? `No new PGs left in the searches for ${city} (${duplicates} duplicates skipped). Use "Search again from start" to re-check.`
        : `No new leads this time for ${city} (${duplicates} duplicates skipped). Click again to search the next areas.`;

  return NextResponse.json({
    message,
    count: inserted.length,
    inserted: inserted.length,
    duplicates,
    noContact,
    withEmail,
    withPhone,
    listingsSeen,
    searchesUsed: placeCalls,
    exhausted,
    progress: { step, total: plan.length },
    leads: inserted,
  });
}
