import { getSupabase } from '@/lib/supabase/client';
import type {
  FeedbackPriority,
  FeedbackStatus as SharedFeedbackStatus,
  MyFeedback,
  PlatformFeedback,
} from '@nexpg/shared/feedback';

export const FEEDBACK_KINDS = [
  { id: 'bug', label: 'Bug', hint: 'Something broke or an error showed up' },
  { id: 'problem', label: 'Stuck', hint: 'I cannot finish what I need to do' },
  { id: 'ux', label: 'Too hectic', hint: 'Confusing or too many steps' },
  { id: 'feature', label: 'Feature idea', hint: 'Something you wish the app had' },
] as const;

export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]['id'];
export type FeedbackStatus = SharedFeedbackStatus;
export type FeedbackAppSource = 'web' | 'android' | 'ios' | 'unknown';
export type { MyFeedback, PlatformFeedback };

export function feedbackKindLabel(kind: string) {
  return FEEDBACK_KINDS.find((k) => k.id === kind)?.label ?? kind;
}

export async function submitUserFeedback(input: {
  kind: FeedbackKind;
  message: string;
  buildingId?: string | null;
  appSource: FeedbackAppSource;
  pagePath?: string | null;
}) {
  const supabase = getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Sign in to send feedback');

  const { error } = await supabase.from('user_feedback').insert({
    owner_id: user.id,
    building_id: input.buildingId ?? null,
    kind: input.kind,
    message: input.message.trim(),
    app_source: input.appSource,
    status: 'new',
    ...(input.pagePath ? { page_path: input.pagePath.slice(0, 160) } : {}),
  });
  if (error) throw error;
}

/* ── Admin inbox ── */

export async function fetchPlatformFeedback(): Promise<PlatformFeedback[]> {
  const { data, error } = await getSupabase().rpc('rpc_platform_feedback_list');
  if (error) throw error;
  return (data as PlatformFeedback[] | null) ?? [];
}

export async function updatePlatformFeedback(
  id: string,
  patch: { status?: SharedFeedbackStatus; priority?: FeedbackPriority; reply?: string; note?: string },
) {
  const { error } = await getSupabase().rpc('rpc_platform_update_feedback', {
    p_id: id,
    p_status: patch.status ?? null,
    p_priority: patch.priority ?? null,
    p_reply: patch.reply ?? null,
    p_note: patch.note ?? null,
  });
  if (error) throw error;
}

/* ── Owner: own notes with the team's reply ── */

export async function fetchMyFeedback(): Promise<MyFeedback[]> {
  const { data, error } = await getSupabase().rpc('rpc_my_feedback');
  // Before the migration the RPC is missing: just show nothing.
  if (error) return [];
  return (data as MyFeedback[] | null) ?? [];
}

export async function markFeedbackRepliesSeen() {
  await getSupabase().rpc('rpc_mark_feedback_replies_seen');
}
