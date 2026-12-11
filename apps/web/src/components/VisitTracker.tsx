'use client';

import { readCookieConsent } from '@/lib/cookies';
import { captureAttribution, getAttribution } from '@/lib/attribution';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { getSupabase } from '@/lib/supabase/client';
import { useAuth } from '@/providers/AuthProvider';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

const VISITOR_KEY = 'runmypg-visitor-id';
const SESSION_KEY = 'runmypg-visit-session-id';

function id(store: Storage, key: string) {
  let value = store.getItem(key);
  if (!value) {
    value = crypto.randomUUID();
    store.setItem(key, value);
  }
  return value;
}

export function VisitTracker() {
  const pathname = usePathname();
  const { user, loading } = useAuth();

  useEffect(() => {
    const capture = () => { captureAttribution(); };
    capture();
    window.addEventListener('runmypg-cookie-consent', capture);
    return () => window.removeEventListener('runmypg-cookie-consent', capture);
  }, [pathname]);

  useEffect(() => {
    if (loading || !pathname || pathname.startsWith('/platform') || isPlatformAdminEmail(user?.email)) return;
    let active = true;
    let touchRecorded = false;
    let signupClaimed = false;
    const track = async () => {
      if (!active || document.visibilityState !== 'visible') return;
      if (!readCookieConsent().optional) {
        localStorage.removeItem(VISITOR_KEY);
        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem('runmypg_attribution');
        return;
      }
      try {
        const attribution = captureAttribution() ?? getAttribution();
        const visitor = id(localStorage, VISITOR_KEY);
        const session = id(sessionStorage, SESSION_KEY);
        const { error } = await getSupabase().rpc('rpc_track_platform_visit', {
          p_visitor_id: visitor,
          p_session_id: session,
          p_path: pathname,
        });
        if (error || !active || !readCookieConsent().optional) return;
        if (attribution && !touchRecorded) {
          const touch = await getSupabase().rpc('rpc_record_marketing_touch', {
            p_visitor_id: visitor,
            p_source: attribution.utm_source ?? '',
            p_medium: attribution.utm_medium ?? '',
            p_campaign: attribution.utm_campaign ?? '',
            p_fbclid: attribution.fbclid ?? '',
          });
          touchRecorded = !touch.error;
        }
        if (attribution && user && !signupClaimed) {
          const claim = await getSupabase().rpc('rpc_claim_signup_attribution', {
            p_source: attribution.utm_source ?? '',
            p_medium: attribution.utm_medium ?? '',
            p_campaign: attribution.utm_campaign ?? '',
            p_fbclid: attribution.fbclid ?? '',
            p_landed_at: attribution.landed_at,
          });
          signupClaimed = !claim.error;
        }
      } catch {
        // Analytics must never interrupt the application.
      }
    };

    track();
    const interval = window.setInterval(track, 60_000);
    document.addEventListener('visibilitychange', track);
    window.addEventListener('runmypg-cookie-consent', track);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', track);
      window.removeEventListener('runmypg-cookie-consent', track);
    };
  }, [pathname, user?.email, loading]);

  return null;
}
