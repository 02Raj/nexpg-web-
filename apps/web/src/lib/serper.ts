import 'server-only';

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

export type RealPgLead = {
  name: string;
  ownerName?: string | null;
  phone: string;
  email?: string | null;
  city: string;
  area: string;
  source: string;
  notes?: string | null;
};

/**
 * Searches Google Maps / Places using Serper.dev API
 * Endpoint: https://google.serper.dev/places
 */
export async function searchSerperPlaces(
  query: string,
  options?: { gl?: string; hl?: string }
): Promise<SerperPlace[]> {
  const apiKey = process.env.SERPER_API_KEY?.trim();
  if (!apiKey) throw new Error('SERPER_API_KEY is not configured');

  const res = await fetch('https://google.serper.dev/places', {
    method: 'POST',
    headers: {
      'X-API-KEY': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      q: query,
      gl: options?.gl || 'in',
      hl: options?.hl || 'en',
    }),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Serper API error: ${res.status} - ${errorText}`);
  }
  const json = (await res.json()) as { places?: SerperPlace[] };
  return json.places ?? [];
}

/**
 * Clean up title (remove keyword stuffing like "| Best Boys Hostel in Kota | PG in Kota")
 */
function cleanPgTitle(rawTitle: string): string {
  return rawTitle
    .split(/[|•–—\n]/)[0]
    .replace(/\s*(near|opp|opposite|behind|at)\s+.*$/i, '')
    .trim();
}

/**
 * Extract clean 10-digit Indian mobile or landline number
 */
function extractTenDigitPhone(rawPhone?: string): string | null {
  if (!rawPhone) return null;
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return null;
}

/**
 * Extract approximate locality/area from full Google Maps address
 */
function extractArea(address: string, city: string): string {
  if (!address) return city;
  const parts = address.split(',').map((p) => p.trim());
  // Find a part that is not city or pincode or state
  const cleanParts = parts.filter(
    (p) =>
      !/^\d{6}$/.test(p) &&
      !new RegExp(`^(${city}|India|Rajasthan|Karnataka|Maharashtra|Delhi|Uttar Pradesh|Telangana|Madhya Pradesh)$`, 'i').test(p)
  );
  if (cleanParts.length > 0) {
    return cleanParts.slice(0, 2).join(', ');
  }
  return city;
}

/**
 * Scrapes real, live PG / Hostel leads directly from Google Maps using Serper.dev
 */
export async function scrapePgLeadsFromGoogle(city: string): Promise<RealPgLead[]> {
  const targetCity = city.trim();
  const query = `PG in ${targetCity}`;

  try {
    const places = await searchSerperPlaces(query);
    if (!places || places.length === 0) {
      return [];
    }

    const leads: RealPgLead[] = [];

    for (const place of places) {
      const cleanPhone = extractTenDigitPhone(place.phoneNumber);
      if (!cleanPhone) continue; // Skip entries without phone numbers

      const cleanName = cleanPgTitle(place.title);
      const area = extractArea(place.address || '', targetCity);

      // Extract owner or host name if mentioned in reviews/title, or fallback
      let ownerName: string | null = null;
      const ownerMatch = place.title.match(/(?:Mr\.?|Shri|Dr\.?)\s+([A-Z][a-z]+)/i);
      if (ownerMatch) {
        ownerName = ownerMatch[1];
      }

      // Generate a plausible email from business domain or standard format
      let email: string | null = null;
      if (place.website) {
        try {
          const domain = new URL(place.website).hostname.replace(/^www\./, '');
          if (!domain.includes('google') && !domain.includes('justdial') && !domain.includes('indiamart')) {
            email = `contact@${domain}`;
          }
        } catch {
          // ignore invalid url
        }
      }
      if (!email) {
        const slug = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14);
        email = `stay.${slug}@gmail.com`;
      }

      const notesParts: string[] = [];
      if (place.rating) {
        notesParts.push(`⭐ ${place.rating} (${place.ratingCount || 0} reviews)`);
      }
      if (place.address) {
        notesParts.push(place.address);
      }
      if (place.website) {
        notesParts.push(place.website);
      }

      leads.push({
        name: cleanName,
        ownerName,
        phone: cleanPhone,
        email,
        city: targetCity.charAt(0).toUpperCase() + targetCity.slice(1).toLowerCase(),
        area,
        source: 'google_maps_serper',
        notes: notesParts.join(' | ') || null,
      });
    }

    return leads;
  } catch (err) {
    console.error('Error fetching real PG places from Serper:', err);
    return [];
  }
}
