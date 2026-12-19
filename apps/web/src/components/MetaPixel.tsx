'use client';

import { readCookieConsent } from '@/lib/cookies';
import { grantPixelConsent, revokePixelConsent, trackPageView } from '@/lib/meta-pixel';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { useAuth } from '@/providers/AuthProvider';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/** Sends Meta PageView on public pages only, after Optional-cookie consent, in production. */
export function MetaPixel() {
  const pathname = usePathname();
  const { user, loading } = useAuth();
  const isAdmin = isPlatformAdminEmail(user?.email);

  useEffect(() => {
    if (loading || isAdmin || !pathname) return;
    trackPageView(pathname);
  }, [pathname, loading, isAdmin]);

  useEffect(() => {
    const onConsent = () => {
      if (readCookieConsent().optional) {
        grantPixelConsent();
        if (!loading && !isAdmin && pathname) trackPageView(pathname);
      } else {
        revokePixelConsent();
      }
    };
    window.addEventListener('runmypg-cookie-consent', onConsent);
    return () => window.removeEventListener('runmypg-cookie-consent', onConsent);
  }, [pathname, loading, isAdmin]);

  return null;
}
