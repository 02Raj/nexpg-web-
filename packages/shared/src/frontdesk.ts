import type { DocKind, Enquiry, EnquirySource, EnquiryStatus, StaffRole } from './database';

/* ------------------------------------------------------------------------- */
/* Enquiries                                                                 */
/* ------------------------------------------------------------------------- */

export const ENQUIRY_SOURCES: ReadonlyArray<{ value: EnquirySource; label: string }> = [
  { value: 'call', label: 'Phone call' },
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'online', label: 'Online listing' },
  { value: 'referral', label: 'Referral' },
  { value: 'other', label: 'Other' },
];

export const ENQUIRY_STATUSES: ReadonlyArray<{ value: EnquiryStatus; label: string }> = [
  { value: 'new', label: 'New' },
  { value: 'visit_booked', label: 'Visit booked' },
  { value: 'visited', label: 'Visited' },
  { value: 'converted', label: 'Joined' },
  { value: 'lost', label: 'Lost' },
];

export const OPEN_ENQUIRY_STATUSES: ReadonlyArray<EnquiryStatus> = ['new', 'visit_booked', 'visited'];

export function enquirySourceLabel(source: EnquirySource | string): string {
  return ENQUIRY_SOURCES.find((s) => s.value === source)?.label ?? 'Other';
}

export function enquiryStatusLabel(status: EnquiryStatus | string): string {
  return ENQUIRY_STATUSES.find((s) => s.value === status)?.label ?? 'New';
}

export function isOpenEnquiry(e: Pick<Enquiry, 'status'>): boolean {
  return OPEN_ENQUIRY_STATUSES.includes(e.status);
}

export type EnquiryDue = { tone: 'today' | 'overdue' | 'upcoming'; text: string } | null;

/**
 * What needs doing next for an open enquiry, relative to `today` (YYYY-MM-DD).
 * A booked visit wins over a follow-up date.
 */
export function enquiryDue(
  e: Pick<Enquiry, 'status' | 'visit_on' | 'follow_up_on'>,
  today: string,
): EnquiryDue {
  if (!isOpenEnquiry(e)) return null;
  if (e.status === 'visit_booked' && e.visit_on) {
    if (e.visit_on === today) return { tone: 'today', text: 'Visit today' };
    if (e.visit_on < today) return { tone: 'overdue', text: 'Visit date passed — did they come?' };
    return { tone: 'upcoming', text: `Visit on ${shortDate(e.visit_on)}` };
  }
  if (e.follow_up_on) {
    if (e.follow_up_on === today) return { tone: 'today', text: 'Call back today' };
    if (e.follow_up_on < today) return { tone: 'overdue', text: `Call back was due ${shortDate(e.follow_up_on)}` };
    return { tone: 'upcoming', text: `Call back on ${shortDate(e.follow_up_on)}` };
  }
  return null;
}

/** Open enquiries needing action today or overdue, most urgent first. */
export function enquiriesNeedingAction<T extends Pick<Enquiry, 'status' | 'visit_on' | 'follow_up_on'>>(
  list: T[],
  today: string,
): T[] {
  const rank = (e: T) => {
    const due = enquiryDue(e, today);
    return due?.tone === 'overdue' ? 0 : due?.tone === 'today' ? 1 : 9;
  };
  return list.filter((e) => rank(e) < 9).sort((a, b) => rank(a) - rank(b));
}

export function enquiryCounts(list: Pick<Enquiry, 'status'>[]) {
  const counts: Record<EnquiryStatus, number> = { new: 0, visit_booked: 0, visited: 0, converted: 0, lost: 0 };
  for (const e of list) counts[e.status] = (counts[e.status] ?? 0) + 1;
  const closed = counts.converted + counts.lost;
  return {
    ...counts,
    open: counts.new + counts.visit_booked + counts.visited,
    /** Share of closed enquiries that joined, 0–100; null until something closes. */
    conversion: closed > 0 ? Math.round((counts.converted / closed) * 100) : null,
  };
}

/** wa.me link with a short, polite message for the enquirer. */
export function enquiryWhatsAppUrl(
  e: Pick<Enquiry, 'full_name' | 'phone' | 'status' | 'visit_on'>,
  buildingName: string,
): string {
  const first = e.full_name.trim().split(/\s+/)[0] || 'there';
  const text =
    e.status === 'visit_booked' && e.visit_on
      ? `Hi ${first}, this is ${buildingName}. Just confirming your visit on ${shortDate(e.visit_on)}. Share a time that suits you and we will keep a bed ready to show.`
      : `Hi ${first}, this is ${buildingName}. Thanks for your enquiry. Beds are available right now — when would you like to come and see the PG?`;
  return `https://wa.me/91${e.phone}?text=${encodeURIComponent(text)}`;
}

/* ------------------------------------------------------------------------- */
/* Tenant documents                                                          */
/* ------------------------------------------------------------------------- */

export const DOC_KINDS: ReadonlyArray<{ value: DocKind; label: string; hint: string }> = [
  { value: 'id_proof', label: 'ID proof', hint: 'Aadhaar, PAN, driving licence or passport' },
  { value: 'photo', label: 'Photo', hint: 'A clear recent photo' },
  { value: 'agreement', label: 'Rent agreement', hint: 'Signed agreement or house rules' },
  { value: 'police', label: 'Police verification', hint: 'Form submitted to the local police station' },
];

export function docKindLabel(kind: string): string {
  return DOC_KINDS.find((d) => d.value === kind)?.label ?? 'Other document';
}

export const DOC_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
export const MAX_DOC_BYTES = 5 * 1024 * 1024;
export const TENANT_DOCS_BUCKET = 'tenant-docs';

/** A checklist item is done when it is ticked or has a file attached. */
export function docsChecklist(docsDone: ReadonlyArray<string> | null | undefined, uploadedKinds: ReadonlyArray<string>) {
  const items = DOC_KINDS.map((d) => {
    const hasFile = uploadedKinds.includes(d.value);
    const ticked = (docsDone ?? []).includes(d.value);
    return { ...d, hasFile, ticked, done: hasFile || ticked };
  });
  const done = items.filter((i) => i.done).length;
  return { items, done, total: items.length, complete: done === items.length };
}

function extFor(mime: string): string {
  if (mime === 'application/pdf') return 'pdf';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

/** Storage path for a tenant file: <building>/<tenant>/<kind>-<stamp>.<ext>. Storage RLS keys off the first folder. */
export function docStoragePath(buildingId: string, tenantId: string, kind: string, mime: string, now = Date.now()): string {
  const safeKind = /^[a-z_]{2,20}$/.test(kind) ? kind : 'other';
  const rand = Math.random().toString(36).slice(2, 8);
  return `${buildingId}/${tenantId}/${safeKind}-${now}-${rand}.${extFor(mime)}`;
}

/* ------------------------------------------------------------------------- */
/* Staff & salary                                                            */
/* ------------------------------------------------------------------------- */

export const STAFF_ROLES: ReadonlyArray<{ value: StaffRole; label: string }> = [
  { value: 'cook', label: 'Cook' },
  { value: 'cleaner', label: 'Cleaner' },
  { value: 'security', label: 'Security guard' },
  { value: 'manager', label: 'Manager' },
  { value: 'caretaker', label: 'Caretaker' },
  { value: 'other', label: 'Other' },
];

export function staffRoleLabel(role: StaffRole | string): string {
  return STAFF_ROLES.find((r) => r.value === role)?.label ?? 'Other';
}

export type SalaryState = 'paid' | 'due' | 'upcoming';

/**
 * Salary state of one staff member for `month` (YYYY-MM-01), given the staff ids
 * already paid for that month. Due once the pay day has arrived (or the month is past).
 */
export function salaryState(
  staff: { id: string; pay_day: number },
  month: string,
  paidStaffIds: ReadonlySet<string>,
  today: string,
): SalaryState {
  if (paidStaffIds.has(staff.id)) return 'paid';
  const thisMonth = `${today.slice(0, 7)}-01`;
  if (month < thisMonth) return 'due';
  return Number(today.slice(8, 10)) >= staff.pay_day ? 'due' : 'upcoming';
}

/* ------------------------------------------------------------------------- */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function shortDate(iso: string): string {
  const [, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} ${MONTHS[(m || 1) - 1]}`;
}

/** YYYY-MM-DD plus `days` (calendar arithmetic, no timezone drift). */
export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** Quick picks for visit / call-back dates. */
export function quickDates(today: string) {
  return [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDaysISO(today, 1) },
    { label: 'In 2 days', value: addDaysISO(today, 2) },
    { label: 'In a week', value: addDaysISO(today, 7) },
  ];
}
