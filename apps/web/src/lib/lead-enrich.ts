import 'server-only';

import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import {
  extractEmails,
  isOwnerWebsite,
  phoneKey,
  rankEmails,
} from '@/lib/lead-contacts';
import { rapidrouterChatCompletion } from '@/lib/rapidrouter';
import { hasSerperKey, searchSerperWeb } from '@/lib/serper';
import type { GrowthLeadEmailSource } from '@nexpg/shared';

const MAX_PAGE_BYTES = 400_000;
const PAGE_TIMEOUT_MS = 6_000;

function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  return (
    v6 === '::1' ||
    v6 === '::' ||
    v6.startsWith('fc') ||
    v6.startsWith('fd') ||
    v6.startsWith('fe80') ||
    v6.startsWith('::ffff:127.') ||
    v6.startsWith('::ffff:10.') ||
    v6.startsWith('::ffff:192.168.')
  );
}

/** Only public http(s) hosts: we fetch URLs that came from Google listings, so guard against internal addresses. */
async function isSafePublicUrl(url: URL): Promise<boolean> {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  if (url.port && url.port !== '80' && url.port !== '443') return false;
  const host = url.hostname;
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return false;
  if (isIP(host)) return !isPrivateIp(host);
  try {
    const addrs = await lookup(host, { all: true });
    return addrs.length > 0 && addrs.every((a) => !isPrivateIp(a.address));
  } catch {
    return false;
  }
}

/** Fetch an HTML page as text (size + time capped, redirects re-checked). Returns null on any problem. */
export async function fetchPageText(rawUrl: string): Promise<{ url: string; html: string } | null> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  for (let hop = 0; hop < 4; hop++) {
    if (!(await isSafePublicUrl(url))) return null;
    let res: Response;
    try {
      res = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; RunMyPG-LeadCheck/1.0)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });
    } catch {
      return null;
    }
    if (res.status >= 300 && res.status < 400) {
      const next = res.headers.get('location');
      if (!next) return null;
      try {
        url = new URL(next, url);
      } catch {
        return null;
      }
      continue;
    }
    if (!res.ok) return null;
    const type = res.headers.get('content-type') ?? '';
    if (type && !/html|text\/plain/i.test(type)) return null;
    const reader = res.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (total < MAX_PAGE_BYTES) {
        const { done, value } = await reader.read();
        if (done || !value) break;
        chunks.push(value);
        total += value.byteLength;
      }
    } catch {
      // keep what we have
    } finally {
      void reader.cancel().catch(() => undefined);
    }
    const html = new TextDecoder('utf-8', { fatal: false }).decode(Buffer.concat(chunks));
    return { url: url.toString(), html };
  }
  return null;
}

/** Same-site links that usually hold contact details. */
function contactLinks(html: string, base: string): string[] {
  const baseUrl = new URL(base);
  const out = new Set<string>();
  for (const m of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]{0,120}?)<\/a>/gi)) {
    const href = m[1];
    const label = m[2].replace(/<[^>]+>/g, ' ');
    if (!/contact|about|reach|enquir|booking|get-in-touch/i.test(`${href} ${label}`)) continue;
    try {
      const u = new URL(href, baseUrl);
      if (u.hostname.replace(/^www\./, '') !== baseUrl.hostname.replace(/^www\./, '')) continue;
      out.add(u.toString());
    } catch {
      // ignore
    }
    if (out.size >= 2) break;
  }
  return [...out];
}

function mailtoEmails(html: string): string[] {
  const found: string[] = [];
  for (const m of html.matchAll(/mailto:([^"'?\s>]+)/gi)) {
    try {
      found.push(...extractEmails(decodeURIComponent(m[1])));
    } catch {
      found.push(...extractEmails(m[1]));
    }
  }
  return found;
}

/** Homepage + up to two contact/about pages of the PG's own website. */
export async function crawlWebsiteForEmails(website: string): Promise<{ emails: string[]; pageUrl: string | null }> {
  if (!isOwnerWebsite(website)) return { emails: [], pageUrl: null };
  const home = await fetchPageText(website);
  if (!home) return { emails: [], pageUrl: null };
  const homeEmails = [...mailtoEmails(home.html), ...extractEmails(home.html)];
  if (homeEmails.length > 0) return { emails: [...new Set(homeEmails)], pageUrl: home.url };

  for (const link of contactLinks(home.html, home.url)) {
    const page = await fetchPageText(link);
    if (!page) continue;
    const emails = [...mailtoEmails(page.html), ...extractEmails(page.html)];
    if (emails.length > 0) return { emails: [...new Set(emails)], pageUrl: page.url };
  }
  return { emails: [], pageUrl: null };
}

/**
 * Google web search for the PG's email. Only snippets that mention the PG (name word or its phone)
 * count, so we don't pick up some other business's address from the same page.
 */
export async function searchWebForEmails(lead: {
  name: string;
  city: string;
  phone?: string | null;
}): Promise<{ emails: string[]; pageUrl: string | null }> {
  if (!hasSerperKey()) return { emails: [], pageUrl: null };
  const key = phoneKey(lead.phone);
  const query = key ? `"${key}" OR "${lead.name}" ${lead.city} email` : `"${lead.name}" ${lead.city} PG email`;
  let results;
  try {
    results = await searchSerperWeb(query, 10);
  } catch {
    return { emails: [], pageUrl: null };
  }
  const nameWords = lead.name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !/^(hostel|boys|girls|residency|stay|stays|coliving)$/.test(w));
  for (const r of results) {
    const text = `${r.title ?? ''} ${r.snippet ?? ''}`;
    const lower = text.toLowerCase();
    const digits = text.replace(/\D/g, '');
    const mentionsPg = (key && digits.includes(key)) || nameWords.some((w) => lower.includes(w));
    if (!mentionsPg) continue;
    const emails = extractEmails(text);
    if (emails.length > 0) return { emails, pageUrl: r.link ?? null };
  }
  return { emails: [], pageUrl: null };
}

/**
 * When a page lists several addresses, ask the LLM which one belongs to this PG.
 * The answer must be one of the candidates (it can't invent one); otherwise we keep our own ranking.
 */
async function chooseWithLlm(
  candidates: string[],
  lead: { name: string; city: string; website?: string | null }
): Promise<string> {
  if (candidates.length < 2 || !process.env.RAPIDROUTER_API_KEY?.trim()) return candidates[0];
  try {
    const answer = await rapidrouterChatCompletion({
      temperature: 0,
      maxTokens: 40,
      messages: [
        {
          role: 'system',
          content:
            'You pick the contact email of a PG/hostel business from a list. Reply with exactly one email copied from the list, or NONE. Never write an email that is not in the list.',
        },
        {
          role: 'user',
          content: `PG: ${lead.name}, ${lead.city}${lead.website ? `\nWebsite: ${lead.website}` : ''}\nEmails found:\n${candidates.join('\n')}`,
        },
      ],
    });
    const picked = answer.trim().toLowerCase().replace(/[<>"'`\s]/g, '');
    return candidates.includes(picked) ? picked : candidates[0];
  } catch {
    return candidates[0];
  }
}

export type FoundEmail = {
  email: string | null;
  source: GrowthLeadEmailSource | null;
  evidenceUrl: string | null;
  candidates: string[];
};

/** Website first (most reliable, free), then a Google search (1 Serper credit). */
export async function findLeadEmail(
  lead: { name: string; city: string; phone?: string | null; website?: string | null },
  opts: { allowSearch?: boolean } = {}
): Promise<FoundEmail> {
  if (lead.website) {
    const site = await crawlWebsiteForEmails(lead.website);
    if (site.emails.length > 0) {
      const ranked = rankEmails(site.emails, lead).slice(0, 5);
      const email = await chooseWithLlm(ranked, lead);
      return { email, source: 'website', evidenceUrl: site.pageUrl, candidates: ranked };
    }
  }
  if (opts.allowSearch !== false) {
    const web = await searchWebForEmails(lead);
    if (web.emails.length > 0) {
      const ranked = rankEmails(web.emails, lead).slice(0, 5);
      const email = await chooseWithLlm(ranked, lead);
      return { email, source: 'search', evidenceUrl: web.pageUrl, candidates: ranked };
    }
  }
  return { email: null, source: null, evidenceUrl: null, candidates: [] };
}

/**
 * LLM-suggested PG localities for a city (e.g. Kota → Talwandi, Landmark City, Rajeev Gandhi Nagar…).
 * Used only to vary Google searches, never shown as lead data.
 */
export async function suggestPgLocalities(city: string): Promise<string[]> {
  if (!process.env.RAPIDROUTER_API_KEY?.trim()) return [];
  try {
    const answer = await rapidrouterChatCompletion({
      temperature: 0.2,
      maxTokens: 220,
      messages: [
        {
          role: 'system',
          content:
            'List neighbourhoods of an Indian city where many PGs/hostels for students or working people are found. Reply with one locality name per line, max 12 lines, no numbering, no extra words. If you do not know the city, reply NONE.',
        },
        { role: 'user', content: city },
      ],
    });
    if (/^none$/i.test(answer.trim())) return [];
    return [
      ...new Set(
        answer
          .split('\n')
          .map((l) => l.replace(/^[\s\-*\d.)]+/, '').replace(/[^\p{L}\p{N}\s.'-]/gu, '').trim())
          .filter((l) => l.length >= 3 && l.length <= 40)
      ),
    ].slice(0, 12);
  } catch {
    return [];
  }
}
