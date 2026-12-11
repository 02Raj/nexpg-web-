export interface AttributionData {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  fbclid?: string;
  landed_at: string;
}

const STORAGE_KEY = 'runmypg_attribution';

/** Capture Meta Ads / UTM parameters from the current URL into localStorage. */
export function captureAttribution(): AttributionData | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const utm_source = params.get('utm_source') || undefined;
    const utm_medium = params.get('utm_medium') || undefined;
    const utm_campaign = params.get('utm_campaign') || undefined;
    const fbclid = params.get('fbclid') || undefined;

    if (utm_source || utm_medium || utm_campaign || fbclid) {
      const data: AttributionData = {
        utm_source: utm_source || (fbclid ? 'meta' : undefined),
        utm_medium,
        utm_campaign,
        fbclid,
        landed_at: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return data;
    }
    return getAttribution();
  } catch {
    return null;
  }
}

export function getAttribution(): AttributionData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AttributionData) : null;
  } catch {
    return null;
  }
}

/** Fire Meta Pixel event if fbq is loaded on the page. */
export function trackMetaPixelEvent(event: 'Lead' | 'CompleteRegistration', params?: Record<string, unknown>) {
  if (typeof window === 'undefined') return;
  const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
  if (typeof fbq === 'function') {
    fbq('track', event, params);
  }
}
