'use client';

import { useAuth } from '@/providers/AuthProvider';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { MarketingNav } from '@/components/marketing/MarketingNav';
import { StickyMobileCta } from '@/components/marketing/ConversionBlocks';

export function MarketingFrame({
  children,
  navScrolled,
  stickyCta = true,
}: {
  children: React.ReactNode;
  navScrolled?: boolean;
  /** Mobile-only bottom bar with signup + Android CTAs. */
  stickyCta?: boolean;
}) {
  const { session } = useAuth();
  const isLoggedIn = Boolean(session);

  return (
    <>
      <MarketingNav isLoggedIn={isLoggedIn} forceScrolled={navScrolled} />
      {children}
      <MarketingFooter />
      {stickyCta && !isLoggedIn ? <StickyMobileCta /> : null}
    </>
  );
}
