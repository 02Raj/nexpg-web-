'use client';

import { installIssueListeners, recordFlow, setIssueContext } from '@/lib/issue-log';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { useAuth } from '@/providers/AuthProvider';
import { issueFlowFromPath, sanitizeIssuePath } from '@nexpg/shared/issues';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export function IssueTracker() {
  const pathname = usePathname();
  const { user, loading } = useAuth();

  useEffect(() => {
    installIssueListeners();
  }, []);

  useEffect(() => {
    if (loading) return;
    const path = sanitizeIssuePath(pathname ?? '/');
    setIssueContext({
      path,
      createdAt: user?.created_at ?? null,
      email: user?.email ?? null,
      adminEmail: user?.email ?? null,
    });
    if (path.startsWith('/platform') || isPlatformAdminEmail(user?.email)) return;
    recordFlow('view', `Opened ${issueFlowFromPath(path)}`);
  }, [pathname, user?.created_at, user?.email, loading]);

  return null;
}
