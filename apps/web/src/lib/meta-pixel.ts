import { readCookieConsent } from '@/lib/cookies';

/**
 * Meta Pixel, loaded only when all of these hold:
 * - production build, NEXT_PUBLIC_META_PIXEL_ID set, and the page is on the real site host
 *   (NEXT_PUBLIC_SITE_URL), so previews and localhost never report;
 * - the visitor allowed Optional cookies;
 * - the page is public marketing/auth (never the owner console, platform admin, receipts or /auth).
 *
 * Only two events are sent: PageView on public pages and CompleteRegistration for a new account.
 * No form data, names, emails, phones, PG names or money is ever passed to fbq.
 * Every function swallows errors: analytics must never break the app.
 */

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[];
  push?: unknown;
  loaded?: boolean;
  version?: string;
  disablePushState?: boolean;
};

type PixelWindow = Window & { fbq?: Fbq; _fbq?: Fbq; __runmypgPixelInit?: boolean };

export const META_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID ?? '').trim();

/** Public pages where a PageView may be sent. Everything else (console, platform, receipts, auth) is excluded. */
const PUBLIC_EXACT = new Set([
  '/',
  '/about',
  '/contact',
  '/cookies',
  '/cookies/preferences',
  '/demo',
  '/download',
  '/forgot-password',
  '/help',
  '/hostel-management-software',
  '/login',
  '/pg-management-software',
  '/pg-rent-collection-software',
  '/privacy',
  '/refund',
  '/room-and-bed-management',
  '/signup',
  '/tenant-management-software',
  '/terms',
  '/trackmypg-alternative',
]);
const PUBLIC_PREFIXES = ['/blog', '/cities/', '/free-tools', '/help/'];

export function isPublicTrackedPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (PUBLIC_EXACT.has(path)) return true;
  return PUBLIC_PREFIXES.some((p) => path === p.replace(/\/$/, '') || path.startsWith(p.endsWith('/') ? p : `${p}/`));
}

/**
 * The only hosts the Pixel may run on. Fixed in code on purpose: NEXT_PUBLIC_SITE_URL has shipped as
 * localhost in production builds, so an env value must never widen (or break) this list.
 * localhost, *.vercel.app previews and every other domain are always excluded.
 */
const PIXEL_HOSTS = new Set(['www.runmypg.in', 'runmypg.in']);

export function isPixelHost(hostname: string): boolean {
  return PIXEL_HOSTS.has(hostname.trim().toLowerCase().replace(/\.$/, ''));
}

/** Production build, Pixel ID present, and running on the live site (never localhost or previews). */
export function pixelEnvironmentOk(): boolean {
  if (typeof window === 'undefined') return false;
  if (process.env.NODE_ENV !== 'production' || !/^\d{6,20}$/.test(META_PIXEL_ID)) return false;
  return isPixelHost(window.location.hostname);
}

export function pixelAllowed(): boolean {
  return pixelEnvironmentOk() && readCookieConsent().optional;
}

/** Installs the official fbq stub + script once. Returns fbq, or null when tracking is not allowed. */
function ensurePixel(): Fbq | null {
  if (!pixelAllowed()) return null;
  const w = window as PixelWindow;
  try {
    if (!w.fbq) {
      // Official Meta base code (stub that queues calls until fbevents.js loads).
      const n: Fbq = function (...args: unknown[]) {
        if (n.callMethod) n.callMethod(...args);
        else n.queue!.push(args);
      } as Fbq;
      if (!w._fbq) w._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      w.fbq = n;
      const t = document.createElement('script');
      t.async = true;
      t.src = 'https://connect.facebook.net/en_US/fbevents.js';
      const first = document.getElementsByTagName('script')[0];
      if (first?.parentNode) first.parentNode.insertBefore(t, first);
      else document.head.appendChild(t);
    }
    if (!w.__runmypgPixelInit) {
      w.__runmypgPixelInit = true;
      // Next.js changes routes with pushState; we send PageView ourselves, only on public pages.
      w.fbq.disablePushState = true;
      // No automatic button-click / form-field events.
      w.fbq('set', 'autoConfig', false, META_PIXEL_ID);
      w.fbq('consent', 'grant');
      w.fbq('init', META_PIXEL_ID);
    }
    return w.fbq;
  } catch {
    return null;
  }
}

let lastPageViewPath: string | null = null;

/** One PageView per public route change (re-renders and Strict Mode re-runs are ignored). */
export function trackPageView(pathname: string) {
  try {
    if (!isPublicTrackedPath(pathname) || pathname === lastPageViewPath) return;
    const fbq = ensurePixel();
    if (!fbq) return;
    lastPageViewPath = pathname;
    // trackSingle, not track: fbevents silently drops a second fbq('track','PageView') in one page load
    // when pushState tracking is off, so client-side route changes would never reach Meta.
    fbq('trackSingle', META_PIXEL_ID, 'PageView');
  } catch {
    // ignore
  }
}

/** When Optional cookies are turned off after the Pixel loaded, stop it sending anything. */
export function revokePixelConsent() {
  try {
    const w = window as PixelWindow;
    if (w.fbq && w.__runmypgPixelInit) w.fbq('consent', 'revoke');
    lastPageViewPath = null;
  } catch {
    // ignore
  }
}

/** Re-enable after a revoke (fbq stays on the page once loaded). */
export function grantPixelConsent() {
  try {
    const w = window as PixelWindow;
    if (w.fbq && w.__runmypgPixelInit) w.fbq('consent', 'grant');
  } catch {
    // ignore
  }
}

const SENT_KEY = 'runmypg-meta-registration-sent';

function alreadySent(eventId: string): boolean {
  try {
    return (localStorage.getItem(SENT_KEY) ?? '').split(',').includes(eventId);
  } catch {
    return false;
  }
}

function markSent(eventId: string) {
  try {
    const ids = (localStorage.getItem(SENT_KEY) ?? '').split(',').filter(Boolean);
    localStorage.setItem(SENT_KEY, [...ids, eventId].slice(-5).join(','));
  } catch {
    // ignore
  }
}

/** Opaque, stable event id from the account id, so Meta can de-duplicate (the raw id is not sent). */
export async function registrationEventId(userId: string): Promise<string | null> {
  try {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`runmypg-reg:${userId}`));
    return `reg_${Array.from(new Uint8Array(bytes).slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('')}`;
  } catch {
    return null;
  }
}

/**
 * CompleteRegistration, at most once per account per browser (plus Meta-side de-dup by eventID).
 * Waits until the URL has left /auth/* so one-time codes in the callback URL never reach Meta.
 */
export function trackCompleteRegistration(eventId: string, method: 'email' | 'google') {
  try {
    if (!eventId || alreadySent(eventId) || !pixelAllowed()) return;
    let tries = 0;
    const send = () => {
      try {
        if (window.location.pathname.startsWith('/auth/')) {
          if (++tries <= 20) window.setTimeout(send, 250);
          return;
        }
        if (alreadySent(eventId)) return;
        const fbq = ensurePixel();
        if (!fbq) return;
        markSent(eventId);
        fbq('trackSingle', META_PIXEL_ID, 'CompleteRegistration', { content_name: 'Owner account', status: true, registration_method: method }, { eventID: eventId });
      } catch {
        // ignore
      }
    };
    send();
  } catch {
    // ignore
  }
}

/** After an OAuth sign-in: ask the server whether this created a new account (once), then track. */
export function claimOAuthRegistration() {
  try {
    if (!pixelAllowed()) return;
    void fetch('/api/auth/meta-registration', { method: 'POST', keepalive: true })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { track?: boolean; eventId?: string } | null) => {
        if (body?.track && body.eventId) trackCompleteRegistration(body.eventId, 'google');
      })
      .catch(() => {});
  } catch {
    // ignore
  }
}
