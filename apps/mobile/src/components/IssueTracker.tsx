import { installIssueListeners, recordFlow, setIssueContext } from '@/lib/issue-log';
import { useAuth } from '@/providers/AuthProvider';
import { issueFlowFromPath, sanitizeIssuePath } from '@nexpg/shared/issues';
import { usePathname } from 'expo-router';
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
    });
    recordFlow('view', `Opened ${issueFlowFromPath(path)}`);
  }, [pathname, user?.created_at, user?.email, loading]);

  return null;
}
