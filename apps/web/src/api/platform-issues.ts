import { getSupabase } from '@/lib/supabase/client';
import type { PlatformIssueEvent, PlatformIssueLog, PlatformIssueUser } from '@nexpg/shared/issues';

export async function fetchPlatformIssues(): Promise<PlatformIssueLog> {
  const { data, error } = await getSupabase().rpc('rpc_platform_issues');
  if (error) throw error;
  return data as PlatformIssueLog;
}

export async function fetchPlatformIssueTimeline(user: Pick<PlatformIssueUser, 'owner_id' | 'email' | 'session_id'>): Promise<PlatformIssueEvent[]> {
  const { data, error } = await getSupabase().rpc('rpc_platform_issue_timeline', {
    p_owner_id: user.owner_id,
    p_email: user.email,
    p_session_id: user.session_id,
  });
  if (error) throw error;
  return (data as PlatformIssueEvent[]) ?? [];
}
