/**
 * Pure helpers for PG-owner lead generation: no network, safe to unit test.
 *
 * Rules:
 *  - An email is only ever *found* (in a page, snippet or the listing), never invented.
 *  - A lead is a duplicate if its phone (last 10 digits), Google place id, or name+city matches.
 */

const EMAIL_RE = /[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,24}/gi;

const JUNK_EMAIL_DOMAINS = [
  'example.com',
  'example.org',
  'domain.com',
  'email.com',
  'yourdomain.com',
  'sentry.io',
  'sentry-next.wixpress.com',
  'wixpress.com',
  'sentry.wixpress.com',
  'wix.com',
  'godaddy.com',
  'justdial.com',
  'indiamart.com',
  'sulekha.com',
  'nobroker.in',
  'magicbricks.com',
  '99acres.com',
  'housing.com',
  'zolostays.com',
  'stanzaliving.com',
  'schema.org',
  'w3.org',
  'googlemail.com.invalid',
];

const JUNK_LOCAL_PARTS = /^(no-?reply|do-?not-?reply|mailer-daemon|postmaster|abuse|privacy|webmaster|test|user|name|email|your\.?email|you)$/i;
const FILE_SUFFIX = /\.(png|jpe?g|gif|webp|svg|css|js|ico|pdf)$/i;

/** De-obfuscate common "name [at] domain [dot] com" patterns before matching. */
export function deobfuscateEmails(text: string): string {
  return text
    .replace(/\s*[[(]\s*at\s*[\])]\s*/gi, '@')
    .replace(/\s*[[(]\s*dot\s*[\])]\s*/gi, '.')
    .replace(/&#64;|&#x40;/gi, '@')
    .replace(/%40/g, '@');
}

export function isPlausibleEmail(raw: string): boolean {
  const email = raw.trim().toLowerCase();
  if (email.length > 120) return false;
  const at = email.lastIndexOf('@');
  if (at < 1) return false;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (FILE_SUFFIX.test(email)) return false;
  if (JUNK_LOCAL_PARTS.test(local)) return false;
  if (/^[0-9a-f]{16,}$/.test(local)) return false; // hashed tracking ids
  if (JUNK_EMAIL_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`))) return false;
  if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  return true;
}

/** All distinct plausible emails in a block of text/HTML, lower-cased, in order of first appearance. */
export function extractEmails(text: string): string[] {
  if (!text) return [];
  const cleaned = deobfuscateEmails(text);
  const out: string[] = [];
  const seen = new Set<string>();
  for (const match of cleaned.matchAll(EMAIL_RE)) {
    const email = match[0].toLowerCase().replace(/\.+$/, '');
    if (seen.has(email) || !isPlausibleEmail(email)) continue;
    seen.add(email);
    out.push(email);
  }
  return out;
}

/** Last 10 digits of an Indian number, or null when there aren't 10 digits. */
export function phoneKey(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 10) return null;
  return digits.slice(-10);
}

/** Mobile numbers can be opened on WhatsApp; landlines (often starting 0/1-5) usually can't. */
export function isLikelyMobile(key?: string | null): boolean {
  return !!key && /^[6-9]\d{9}$/.test(key);
}

const NAME_NOISE = /\b(pg|p\.g|paying guest|hostel|hostels|boys|girls|gents|ladies|men|women|co-?living|coliving|stay|stays|residency|accommodation|for|and|&|the|in|near|luxury|premium|executive)\b/gi;

/** Loose key for "same PG, same city" even when Google titles differ a bit. */
export function nameCityKey(name: string, city: string): string {
  const n = name.toLowerCase().replace(NAME_NOISE, ' ').replace(/[^a-z0-9]+/g, '');
  const c = city.toLowerCase().replace(/[^a-z0-9]+/g, '');
  return `${n || name.toLowerCase().replace(/[^a-z0-9]+/g, '')}@${c}`;
}

export function cityKey(city: string): string {
  return city.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function titleCaseCity(city: string): string {
  return city
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/** Hostnames we should not crawl for an owner email (directories, socials, maps). */
const NON_OWNER_HOSTS = [
  'google.',
  'goo.gl',
  'facebook.com',
  'fb.com',
  'instagram.com',
  'wa.me',
  'whatsapp.com',
  'justdial.com',
  'indiamart.com',
  'sulekha.com',
  'magicbricks.com',
  '99acres.com',
  'nobroker.in',
  'housing.com',
  'booking.com',
  'makemytrip.com',
  'goibibo.com',
  'oyorooms.com',
  'airbnb.',
  'linktr.ee',
  'youtube.com',
  'twitter.com',
  'x.com',
];

export function isOwnerWebsite(url?: string | null): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return !NON_OWNER_HOSTS.some((h) => host.includes(h));
  } catch {
    return false;
  }
}

export function websiteHost(url?: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Pick the most trustworthy email from candidates.
 * Order: same domain as the PG website > mentions PG name words > free-mail (gmail etc.) > anything.
 */
export function rankEmails(
  candidates: string[],
  ctx: { website?: string | null; name: string }
): string[] {
  const host = websiteHost(ctx.website);
  const nameWords = ctx.name
    .toLowerCase()
    .replace(NAME_NOISE, ' ')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);
  const score = (email: string) => {
    const [local, domain] = email.split('@');
    let s = 0;
    if (host && (domain === host || domain.endsWith(`.${host}`) || host.endsWith(`.${domain}`))) s += 100;
    if (nameWords.some((w) => local.includes(w) || domain.includes(w))) s += 40;
    if (/^(info|contact|hello|enquiry|enquiries|booking|bookings|admin|support|reservations?)$/.test(local)) s += 10;
    if (/^(gmail|yahoo|hotmail|outlook|rediffmail|ymail|live)\./.test(domain)) s += 5;
    return s;
  };
  return [...new Set(candidates)].sort((a, b) => score(b) - score(a));
}

/** Search-query rotation so a second scrape of the same city asks Google for different listings. */
export const BASE_QUERY_TEMPLATES = [
  'PG in {city}',
  'boys PG in {city}',
  'girls PG in {city}',
  'hostel in {city}',
  'paying guest in {city}',
  'coliving in {city}',
  'PG for working professionals in {city}',
  'student hostel in {city}',
] as const;

export const LOCALITY_QUERY_TEMPLATES = ['PG in {area}, {city}', 'hostel in {area}, {city}'] as const;

export const PAGES_PER_QUERY = 3;

export type ScrapeStep = { query: string; page: number };

/** Every (query, page) pair for a city, in the order we should spend Serper credits. */
export function buildScrapePlan(city: string, localities: string[]): ScrapeStep[] {
  const queries: string[] = BASE_QUERY_TEMPLATES.map((t) => t.replace('{city}', city));
  for (const area of localities) {
    for (const t of LOCALITY_QUERY_TEMPLATES) {
      queries.push(t.replace('{area}', area).replace('{city}', city));
    }
  }
  const plan: ScrapeStep[] = [];
  // Page 1 of everything first (freshest variety), then deeper pages.
  for (let page = 1; page <= PAGES_PER_QUERY; page++) {
    for (const query of queries) plan.push({ query, page });
  }
  return plan;
}

/** Clean "Shree PG | Best boys hostel in Kota | PG near Allen" → "Shree PG". */
export function cleanPgTitle(rawTitle: string): string {
  const first = rawTitle.split(/[|•–—\n]/)[0] ?? rawTitle;
  return first.replace(/\s*(near|opp|opposite|behind)\s+.*$/i, '').trim() || rawTitle.trim();
}

/** Locality from a Google Maps address, without pincode/state/country/city. */
export function extractArea(address: string | undefined, city: string): string | null {
  if (!address) return null;
  const parts = address.split(',').map((p) => p.trim()).filter(Boolean);
  const cityLower = city.toLowerCase();
  const clean = parts.filter(
    (p) =>
      !/\b\d{6}\b/.test(p) &&
      p.toLowerCase() !== cityLower &&
      !/^(india|rajasthan|karnataka|maharashtra|delhi|new delhi|uttar pradesh|telangana|madhya pradesh|bihar|haryana|gujarat|tamil nadu|west bengal|punjab|kerala|uttarakhand|odisha|andhra pradesh|jharkhand|chandigarh)$/i.test(p)
  );
  // Prefer the locality just before the city (e.g. "Talwandi") over house numbers.
  const tail = clean.slice(-2).filter((p) => !/\d/.test(p) && p.length <= 40);
  if (tail.length > 0) return tail.join(', ');
  return clean[0] ?? null;
}

/* ── Follow-up cadence ── */

/** Days to wait after message #n before the next one: after 1st → 3 days, after 2nd → 7 days, then stop. */
export const FOLLOW_UP_GAPS = [3, 7] as const;
export const MAX_TOUCHES = FOLLOW_UP_GAPS.length + 1;

export function todayIST(now = new Date()): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** What to save on a lead after you message it. */
export function afterTouch(
  lead: { touch_count?: number | null; status: string },
  now = new Date()
): { touch_count: number; next_follow_up_on: string | null; last_contacted_at: string; status?: 'contacted' } {
  const touches = (lead.touch_count ?? 0) + 1;
  const gap = FOLLOW_UP_GAPS[touches - 1];
  return {
    touch_count: touches,
    next_follow_up_on: gap != null && lead.status !== 'converted' && lead.status !== 'rejected' ? addDays(todayIST(now), gap) : null,
    last_contacted_at: now.toISOString(),
    ...(lead.status === 'new' ? { status: 'contacted' as const } : {}),
  };
}

type QueueLead = {
  status: string;
  do_not_contact?: boolean | null;
  touch_count?: number | null;
  next_follow_up_on?: string | null;
  phone?: string | null;
  email?: string | null;
};

/** null = nothing to do today; otherwise why this lead is in today's list. */
export function dueReason(lead: QueueLead, today = todayIST()): 'first' | 'follow_up' | null {
  if (lead.do_not_contact || lead.status === 'converted' || lead.status === 'rejected') return null;
  if (!lead.phone && !lead.email) return null;
  if ((lead.touch_count ?? 0) === 0 && lead.status === 'new') return 'first';
  if (lead.next_follow_up_on && lead.next_follow_up_on <= today) return 'follow_up';
  return null;
}

/** Follow-ups first (they are warmer), then oldest overdue, then new leads. */
export function compareDue(a: QueueLead & { created_at: string }, b: QueueLead & { created_at: string }): number {
  const ra = dueReason(a) === 'follow_up' ? 0 : 1;
  const rb = dueReason(b) === 'follow_up' ? 0 : 1;
  if (ra !== rb) return ra - rb;
  if (ra === 0) return (a.next_follow_up_on ?? '').localeCompare(b.next_follow_up_on ?? '');
  return b.created_at.localeCompare(a.created_at);
}

/** Signup link for outreach, tagged so signups from it show up as outreach in attribution. */
export function leadSignupUrl(channel: 'whatsapp' | 'email'): string {
  return `https://www.runmypg.in/signup?utm_source=${channel}&utm_medium=outreach&utm_campaign=pg_leads`;
}

/** Every outreach message ends with the signup link, including AI drafts and hand-edited ones. */
export function withSignupLink(message: string, channel: 'whatsapp' | 'email'): string {
  const text = message.trim();
  if (/runmypg\.in\/signup/i.test(text)) return text;
  const line = `Start free (no card, about 10 minutes to set up): ${leadSignupUrl(channel)}`;
  // Keep the link above an email sign-off.
  const signOff = text.search(/\n\s*(best regards|regards|thanks|thank you|warm regards),?\s*\n/i);
  if (signOff > 0) return `${text.slice(0, signOff).trimEnd()}\n\n${line}\n${text.slice(signOff)}`;
  return `${text}\n\n${line}`;
}

/** Older AI drafts promised automatic WhatsApp sending, which RunMyPG does not do: the owner taps send. */
export function hasOutdatedClaim(draft: string | null | undefined): boolean {
  return /automated (rent |whatsapp )*slips|automating rent|sends? (the )?(rent )?reminders and receipts on whatsapp for you/i.test(draft ?? '');
}

/** Leads who filled our Meta ad form: they asked first, so the opener says so instead of a cold pitch. */
export function adLeadMessage(lead: { owner_name?: string | null; notes?: string | null }, channel: 'whatsapp' | 'email'): string {
  const first = lead.owner_name?.trim().split(/\s+/)[0] ?? '';
  const hi = first ? `Hi ${first}` : 'Hello';
  const where = /instagram/i.test(lead.notes ?? '') ? 'Instagram' : /facebook/i.test(lead.notes ?? '') ? 'Facebook' : 'our ad';
  const beds = lead.notes?.match(/(more than 100|51[–-]100|\d+[–-]\d+) beds/i)?.[0];
  const body = `${hi}, this is from RunMyPG. You filled our form on ${where}${beds ? ` for your PG/hostel (${beds})` : ''}, thank you!\n\nRunMyPG shows who has paid rent and who is due, which beds are empty, electricity bills per room, and rent reminders and receipts you send on WhatsApp in one tap. It is free to use.\n\nYou can set it up here in about 10 minutes: ${leadSignupUrl(channel)}\n\nWith a big PG, I can also add your rooms and tenants for you from your register or Excel. Should I call you for 5 minutes?`;
  if (channel === 'whatsapp') return body;
  return `Subject: Your RunMyPG request\n\n${body}`;
}

/** Short, different message for each follow-up so it doesn't read as a copy-paste. */
export function followUpMessage(
  lead: { name: string; city: string; owner_name?: string | null; touch_count?: number | null },
  channel: 'whatsapp' | 'email'
): string {
  const touch = lead.touch_count ?? 0;
  const hi = lead.owner_name?.trim() ? `Hi ${lead.owner_name.trim()}` : 'Hello';
  const body =
    touch <= 1
      ? `${hi}, following up on my earlier message about ${lead.name}. Many PG owners${lead.city && lead.city !== 'Not given' ? ` in ${lead.city}` : ''} lose time chasing rent every month. With RunMyPG you see who has paid and who is due, and send the rent reminder or receipt on WhatsApp in one tap. It is free to use.\n\nTry it here: ${leadSignupUrl(channel)}`
      : `${hi}, last note from my side about ${lead.name}. If rent, beds and bills are already easy for you, no problem at all. If not, you can set up RunMyPG yourself in about 10 minutes: ${leadSignupUrl(channel)}\n\nHappy to help on a call any time.`;
  if (channel === 'whatsapp') return body;
  const subject = touch <= 1 ? `Re: ${lead.name}` : `Last note about ${lead.name}`;
  return `Subject: ${subject}\n\n${body}`;
}
