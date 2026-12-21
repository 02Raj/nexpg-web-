/**
 * Pure helpers for the Monid Lead Finder (no network). Reuses the scraper's email/phone helpers
 * read-only, by import; nothing in lead-contacts.ts is changed.
 */
import { extractEmails, isLikelyMobile, phoneKey, websiteHost } from '@/lib/lead-contacts';
import type { MonidLeadTier, MonidSiteStatus } from '@nexpg/shared';

export const MONID_CATEGORIES = {
  pg: { label: 'PG / paying guest', terms: ['PG', 'paying guest'] },
  boys_hostel: { label: 'Boys hostel / PG', terms: ['boys PG', 'boys hostel'] },
  girls_hostel: { label: 'Girls hostel / PG', terms: ['girls PG', 'girls hostel'] },
  student_hostel: { label: 'Student hostel', terms: ['student hostel'] },
  coliving: { label: 'Co-living', terms: ['co living'] },
  working_professionals: { label: 'Working professionals PG', terms: ['PG for working professionals'] },
} as const;
export type MonidCategory = keyof typeof MONID_CATEGORIES;
export const RESULT_LIMITS = [10, 25, 50, 100] as const;

export type MonidFilters = {
  country: 'India';
  state: string;
  city: string;
  locality?: string;
  categories: MonidCategory[];
  keyword?: string;
};

const clean = (s: unknown, max = 80) =>
  typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';

/** Validates admin input. Returns an error message, or the normalised filters. */
export function parseFilters(body: unknown): { filters: MonidFilters; limit: number } | { error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const city = clean(b.city);
  const state = clean(b.state);
  if (city.length < 2) return { error: 'Enter a city.' };
  if (state.length < 2) return { error: 'Enter a state.' };
  const limit = Number(b.limit);
  if (!RESULT_LIMITS.includes(limit as (typeof RESULT_LIMITS)[number])) return { error: 'Choose 10, 25, 50 or 100 results.' };
  const cats = (Array.isArray(b.categories) ? b.categories : []).filter((c): c is MonidCategory => typeof c === 'string' && c in MONID_CATEGORIES);
  const categories: MonidCategory[] = cats.length ? [...new Set(cats)].slice(0, 6) : ['pg'];
  const locality = clean(b.locality) || undefined;
  const keyword = clean(b.keyword, 60) || undefined;
  return { filters: { country: 'India', state, city, locality, categories, keyword }, limit };
}

/** One Maps query per category term (plus the keyword). Kept small: each query is one paid call. */
export function buildQueryPlan(f: MonidFilters): { query: string; location: string }[] {
  const place = f.locality ? `${f.locality}, ${f.city}` : f.city;
  const location = `${place}, ${f.state}, India`;
  const queries = new Set<string>();
  for (const c of f.categories) queries.add(`${MONID_CATEGORIES[c].terms[0]} in ${place}`);
  if (f.keyword) queries.add(`${f.keyword} in ${place}`);
  return [...queries].slice(0, 6).map((query) => ({ query, location }));
}

const PG_WORDS = /\b(pg|p\.g\.|paying guest|hostel|co-?living|coliving|living spaces?|rooms?|residency|stay|stays|homes?|accommodation)\b/i;
const NOT_PG =
  /\b(cabs?|taxi|travels?|tours?|tour operator|hotel|resort|restaurant|cafe|dhaba|school|college|university|hospital|clinic|packers|movers|real estate|property dealer|builders?|bank|atm|salon|gym|car rental|bike rental|courier)\b/i;

/** PG / hostel / co-living listing, using the Maps category when present. */
export function isRelevantBusiness(name: string, category?: string | string[] | null): boolean {
  const cat = Array.isArray(category) ? category.join(' ') : category ?? '';
  const text = `${name} ${cat}`;
  if (NOT_PG.test(text) && !/\b(pg|paying guest|hostel|co-?living)\b/i.test(cat)) return false;
  return PG_WORDS.test(text);
}

/** Inside the searched city (Gurgaon and Gurugram are the same place). */
const CITY_ALIASES: Record<string, string[]> = {
  gurgaon: ['gurgaon', 'gurugram'],
  gurugram: ['gurgaon', 'gurugram'],
  bangalore: ['bangalore', 'bengaluru'],
  bengaluru: ['bangalore', 'bengaluru'],
  bombay: ['bombay', 'mumbai'],
  mumbai: ['bombay', 'mumbai'],
};
export function inCity(address: string | null | undefined, city: string): boolean {
  if (!address) return true; // no address: keep; the query already scoped the area
  const a = address.toLowerCase();
  const key = city.toLowerCase().trim();
  return (CITY_ALIASES[key] ?? [key]).some((c) => a.includes(c));
}

/** Listing sites, marketplaces and social pages: never the PG's own website or email. */
export const AGGREGATOR_HOSTS =
  /(^|\.)(magicpin|nobroker|stanzaliving|zolostays|zolo|cofynd|justdial|sulekha|indiamart|facebook|instagram|google|goo\.gl|wa\.me|whatsapp|youtube|linkedin|housing|99acres|magicbricks|olx|quikr|booking|makemytrip|oyorooms|oyo|airbnb|hostelworld|tripadvisor|yatra|goibibo|colive|placio|settl|yourspace|housr|isthara|nestaway|flatmates|squareyards|commonfloor|nestaway)\.[a-z.]+$/i;

export function isAggregatorHost(host: string | null | undefined): boolean {
  return !!host && AGGREGATOR_HOSTS.test(host);
}

/** Emails owned by an aggregator or platform, not the PG. */
export function isAggregatorEmail(email: string): boolean {
  const domain = email.split('@')[1] ?? '';
  return AGGREGATOR_HOSTS.test(domain);
}

export type FetchedPage = { url: string; finalUrl?: string; text: string; links: string[] };

/** Parked / for-sale / empty domain (the pilot found "godaddy forsale" pages). */
export function isParkedPage(p: FetchedPage): boolean {
  const t = p.text.toLowerCase();
  if (p.links.some((l) => /godaddy\.com\/forsale|sedo\.com|dan\.com\/buy|afternic|\/\/ww\d+\./i.test(l))) return true;
  if (/(this domain|domain name) (is|may be) for sale|buy this domain|parked free|domain parking/.test(t)) return true;
  return t.replace(/\s+/g, '').length < 40;
}

/** Same-site contact / about pages, at most two. */
export function pickContactPages(p: FetchedPage): string[] {
  const host = websiteHost(p.finalUrl || p.url);
  if (!host) return [];
  const out: string[] = [];
  for (const l of p.links) {
    if (websiteHost(l) !== host) continue;
    if (!/contact|reach-?us|enquir|about/i.test(l) || /\.(jpg|jpeg|png|pdf|webp)(\?|$)/i.test(l)) continue;
    const u = l.split('#')[0];
    if (!out.includes(u) && u !== (p.finalUrl || p.url)) out.push(u);
    if (out.length === 2) break;
  }
  return out;
}

export type PageEvidence = { emails: string[]; whatsapp: string[]; emailUrl: string | null; whatsappUrl: string | null };

/** Emails (text + mailto) and WhatsApp numbers published on a page: wa.me / api.whatsapp.com links, or "WhatsApp" next to a mobile. */
export function extractEvidence(p: FetchedPage): PageEvidence {
  const mailto = p.links
    .filter((l) => /^mailto:/i.test(l))
    .map((l) => decodeURIComponent(l.slice(7)).split('?')[0]);
  const emails = extractEmails(`${p.text}\n${mailto.join(' ')}`).filter((e) => !isAggregatorEmail(e));
  const wa = new Set<string>();
  for (const l of p.links) {
    const m = l.match(/(?:wa\.me\/|whatsapp\.com\/send\/?\?(?:[^#]*&)?phone=)\+?(\d{10,13})/i);
    const k = m ? phoneKey(m[1]) : null;
    if (k && isLikelyMobile(k)) wa.add(k);
  }
  for (const m of p.text.matchAll(/whats\s*app[^0-9+\n]{0,25}(\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})/gi)) {
    const k = phoneKey(m[2]);
    if (k) wa.add(k);
  }
  const url = p.finalUrl || p.url;
  return { emails, whatsapp: [...wa], emailUrl: emails.length ? url : null, whatsappUrl: wa.size ? url : null };
}

export function mergeEvidence(list: PageEvidence[]): PageEvidence {
  const emails: string[] = [];
  const whatsapp: string[] = [];
  let emailUrl: string | null = null;
  let whatsappUrl: string | null = null;
  for (const e of list) {
    for (const x of e.emails) if (!emails.includes(x)) emails.push(x);
    for (const x of e.whatsapp) if (!whatsapp.includes(x)) whatsapp.push(x);
    emailUrl ??= e.emailUrl;
    whatsappUrl ??= e.whatsappUrl;
  }
  return { emails, whatsapp, emailUrl, whatsappUrl };
}

/** Premium = email + website-published WhatsApp; Potential = email + mobile; Basic = mobile only. */
export function classifyTier(input: { emails: string[]; whatsapp: string[]; mobile: string | null }): MonidLeadTier {
  const email = input.emails.length > 0;
  if (email && input.whatsapp.length > 0) return 'premium';
  if (email && input.mobile) return 'potential';
  if (input.mobile) return 'basic';
  return 'no_contact';
}

export const toE164 = (key: string | null) => (key ? `+91${key}` : null);

/** A Maps place from crawl4ai /google/maps-places, normalised. */
export type Candidate = {
  name: string;
  category: string | null;
  address: string | null;
  phoneKey: string | null;
  website: string | null;
  host: string | null;
  placeId: string | null;
  cid: string | null;
  rating: number | null;
  reviews: number | null;
  mapsUrl: string | null;
};

export function normalisePlace(row: Record<string, unknown>): Candidate | null {
  const name = clean(row.name, 200);
  if (!name) return null;
  const website = typeof row.website === 'string' && /^https?:\/\//i.test(row.website) ? row.website : null;
  const host = websiteHost(website);
  const placeId = typeof row.place_id === 'string' ? row.place_id : null;
  const cid = row.cid != null && /^\d+$/.test(String(row.cid)) ? String(row.cid) : null;
  const cat = Array.isArray(row.categories) && row.categories.length ? (row.categories as string[]).join(', ') : clean(row.category, 120) || null;
  return {
    name,
    category: cat,
    address: clean(row.address, 300) || null,
    phoneKey: phoneKey(typeof row.phone === 'string' ? row.phone : null),
    website,
    host,
    placeId,
    cid,
    rating: Number.isFinite(Number(row.rating)) && row.rating != null ? Number(row.rating) : null,
    reviews: Number.isFinite(Number(row.review_count)) && row.review_count != null ? Number(row.review_count) : null,
    mapsUrl: typeof row.url === 'string' && /^https:\/\/(www\.)?google\./.test(row.url)
      ? row.url
      : placeId
        ? `https://www.google.com/maps/place/?q=place_id:${placeId}`
        : null,
  };
}

/**
 * Same listing seen twice: same Google place (place_id or cid), or same phone and same name.
 * Branches of one chain have different places, so a shared email, website or phone alone never merges them.
 */
export function sameListing(a: Candidate, b: Candidate): boolean {
  if (a.placeId && b.placeId) return a.placeId === b.placeId;
  if (a.cid && b.cid) return a.cid === b.cid;
  const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  return !!a.phoneKey && a.phoneKey === b.phoneKey && n(a.name) === n(b.name);
}

export function siteStatusFor(c: Candidate, pages: Record<string, { status: MonidSiteStatus }>): MonidSiteStatus {
  if (!c.host) return 'no_website';
  if (isAggregatorHost(c.host)) return 'aggregator';
  return pages[c.host]?.status ?? 'fetch_failed';
}

// ---- CSV ----
const csvCell = (v: unknown) => {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // spreadsheet formula injection
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  return `\uFEFF${[columns.join(','), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(','))].join('\r\n')}\r\n`;
}
