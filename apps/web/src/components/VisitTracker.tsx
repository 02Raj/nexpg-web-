'use client';

import { readCookieConsent } from '@/lib/cookies';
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
    if (loading || !pathname || pathname.startsWith('/platform') || isPlatformAdminEmail(user?.email)) return;
    let active = true;
    const track = () => {
      if (!active || document.visibilityState !== 'visible') return;
      if (!readCookieConsent().optional) {
        localStorage.removeItem(VISITOR_KEY);
        sessionStorage.removeItem(SESSION_KEY);
        return;
      }
      try {
        const visitor = id(localStorage, VISITOR_KEY);
        const session = id(sessionStorage, SESSION_KEY);
        void getSupabase().rpc('rpc_track_platform_visit', {
          p_visitor_id: visitor,
          p_session_id: session,
          p_path: pathname,
        });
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
