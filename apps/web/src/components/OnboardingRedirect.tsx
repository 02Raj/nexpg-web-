'use client';

import { FirstPropertyDialog } from '@/components/onboarding/FirstPropertyDialog';
import { recordFlow, setIssueContext } from '@/lib/issue-log';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { useAuth } from '@/providers/AuthProvider';
import { useBuilding } from '@/providers/BuildingProvider';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

/**
 * New owners (Google or email) with no PG get the first-property dialog on top of the console.
 * The dialog stays open across its own steps even after the first building exists.
 */
export function OnboardingRedirect() {
  const { buildings, loading, loadFailed } = useBuilding();
  const { user } = useAuth();
  const pathname = usePathname() ?? '/';
  const [inProgress, setInProgress] = useState(false);

  const needsSetup =
    !loading &&
    // A failed request also looks like "no PG"; asking then would create a duplicate property.
    !loadFailed &&
    buildings.length === 0 &&
    !isPlatformAdminEmail(user?.email) &&
    !pathname.startsWith('/setup') &&
    !pathname.startsWith('/platform');

  useEffect(() => {
    if (needsSetup) setInProgress(true);
  }, [needsSetup]);

  useEffect(() => {
    if (!inProgress) return;
    setIssueContext({ flow: 'first_property' });
    recordFlow('opened', 'First PG setup opened');
  }, [inProgress]);

  if (!inProgress) return null;
  return <FirstPropertyDialog onFinished={() => setInProgress(false)} />;
}
