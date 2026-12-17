import 'server-only';

/**
 * Serper.dev (Google results API).
 *  - /places: Google Maps listings (name, address, phone, website, cid). ~10 per page, `page` starts at 1.
 *  - /search: Google web results; snippets often carry the email a PG posted on Justdial/Facebook/its site.
 * Each request costs one Serper credit, so callers should keep the count small.
 */

export type SerperPlace = {
  position?: number;
  title: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  rating?: number;
  ratingCount?: number;
  category?: string;
  phoneNumber?: string;
  website?: string;
  cid?: string;
};

export type SerperOrganic = {
  title?: string;
  link?: string;
  snippet?: string;
};

function serperKey(): string {
  const apiKey = process.env.SERPER_API_KEY?.trim();
  if (!apiKey) throw new Error('SERPER_API_KEY is not configured');
  return apiKey;
}

export function hasSerperKey(): boolean {
  return !!process.env.SERPER_API_KEY?.trim();
}

async function serperPost<T>(path: 'places' | 'search', body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://google.serper.dev/${path}`, {
    method: 'POST',
    headers: { 'X-API-KEY': serperKey(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ gl: 'in', hl: 'en', ...body }),
    signal: AbortSignal.timeout(12_000),
  });
  if (!res.ok) {
    const errorText = await res.text().catch(() => '');
    throw new Error(`Serper ${path} error: ${res.status} ${errorText.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

/** Google Maps listings for a query. `page` starts at 1. */
export async function searchSerperPlaces(query: string, page = 1): Promise<SerperPlace[]> {
  const json = await serperPost<{ places?: SerperPlace[] }>('places', { q: query, page });
  return json.places ?? [];
}

/** Google web results (title, link, snippet) for a query. */
export async function searchSerperWeb(query: string, num = 10): Promise<SerperOrganic[]> {
  const json = await serperPost<{ organic?: SerperOrganic[] }>('search', { q: query, num });
  return json.organic ?? [];
}
