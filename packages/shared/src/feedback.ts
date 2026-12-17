/** Owner feedback → platform issue inbox. Shared by web, Android and the admin portal. */

export type FeedbackKind = 'bug' | 'feature' | 'problem' | 'ux';
export type FeedbackStatus = 'new' | 'read' | 'in_progress' | 'resolved' | 'wont_fix' | 'archived';
export type FeedbackPriority = 'low' | 'normal' | 'high';

export const FEEDBACK_STATUSES: ReadonlyArray<{ value: Exclude<FeedbackStatus, 'read'>; label: string; ownerLabel: string }> = [
  { value: 'new', label: 'New', ownerLabel: 'Received' },
  { value: 'in_progress', label: 'In progress', ownerLabel: 'We are on it' },
  { value: 'resolved', label: 'Resolved', ownerLabel: 'Fixed' },
  { value: 'wont_fix', label: 'Won’t fix', ownerLabel: 'Closed' },
  { value: 'archived', label: 'Archived', ownerLabel: 'Closed' },
];

export const FEEDBACK_PRIORITIES: ReadonlyArray<{ value: FeedbackPriority; label: string }> = [
  { value: 'high', label: 'High' },
  { value: 'normal', label: 'Normal' },
  { value: 'low', label: 'Low' },
];

const normal = (s: FeedbackStatus | string) => (s === 'read' ? 'in_progress' : s);

export function feedbackStatusLabel(status: FeedbackStatus | string): string {
  return FEEDBACK_STATUSES.find((x) => x.value === normal(status))?.label ?? 'New';
}

/** What the owner sees for their own note. */
export function feedbackOwnerStatus(status: FeedbackStatus | string): string {
  return FEEDBACK_STATUSES.find((x) => x.value === normal(status))?.ownerLabel ?? 'Received';
}

export function isOpenFeedback(status: FeedbackStatus | string): boolean {
  const s = normal(status);
  return s === 'new' || s === 'in_progress';
}

/** Owner's view of one note (no internal admin note). */
export type MyFeedback = {
  id: string;
  kind: FeedbackKind;
  message: string;
  app_source: string;
  status: FeedbackStatus;
  admin_reply: string | null;
  replied_at: string | null;
  reply_seen_at: string | null;
  resolved_at: string | null;
  created_at: string;
};

export function unseenReplies(list: ReadonlyArray<Pick<MyFeedback, 'admin_reply' | 'reply_seen_at'>>): number {
  return list.filter((f) => f.admin_reply && !f.reply_seen_at).length;
}

/** Admin's view, with owner and property context. */
export type PlatformFeedback = MyFeedback & {
  owner_id: string;
  owner_email: string | null;
  owner_name: string | null;
  owner_since: string | null;
  owner_buildings: number;
  owner_active_tenants: number;
  owner_feedback_count: number;
  building_id: string | null;
  building_name: string | null;
  building_city: string | null;
  priority: FeedbackPriority;
  admin_note: string | null;
  page_path: string | null;
  app_version: string | null;
  updated_at: string;
};

/** Pre-filled email to the owner carrying the admin's reply. */
export function feedbackReplyMailto(f: Pick<PlatformFeedback, 'owner_email' | 'owner_name' | 'message'>, reply: string): string | null {
  if (!f.owner_email) return null;
  const first = (f.owner_name ?? '').trim().split(/\s+/)[0];
  const quoted = f.message.length > 300 ? `${f.message.slice(0, 300)}…` : f.message;
  const body = `Hi${first ? ` ${first}` : ''},\n\n${reply.trim()}\n\nYour note:\n"${quoted}"\n\n— Team RunMyPG`;
  return `mailto:${f.owner_email}?subject=${encodeURIComponent('Re: your RunMyPG feedback')}&body=${encodeURIComponent(body)}`;
}
