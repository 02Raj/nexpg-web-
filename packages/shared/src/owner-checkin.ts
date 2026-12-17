/**
 * Platform admin → owner "check-in" emails. Pure logic: given an owner's usage
 * snapshot, decide where they are stuck and draft a short, specific email.
 */

export type OwnerCheckinContext = {
  owner_id: string;
  full_name: string | null;
  email: string;
  is_active: boolean;
  signed_up_at: string;
  days_since_signup: number;
  buildings: number;
  first_building_name: string | null;
  first_building_city: string | null;
  rooms: number;
  beds: number;
  occupied_beds: number;
  active_tenants: number;
  tenants_total: number;
  invoices_total: number;
  invoices_this_month: number;
  paid_this_month: number;
  pending_this_month: number;
  pending_amount_this_month: number;
  expenses_total: number;
  caretakers: number;
  enquiries_total: number;
  last_tenant_added_at: string | null;
  last_web_day: string | null;
  last_mobile_day: string | null;
  web_days_30: number;
  mobile_days_30: number;
  apk_status: string | null;
  open_feedback: number;
  emails_sent: number;
  last_email: { subject: string; stage: string; sent_at: string } | null;
  /** YYYY-MM-DD, India time. */
  today: string;
};

export type CheckinStage =
  | 'no_property'
  | 'no_rooms'
  | 'no_tenants'
  | 'no_bills'
  | 'pending_rent'
  | 'dormant'
  | 'healthy';

export const CHECKIN_STAGES: Record<CheckinStage, { label: string; tone: 'red' | 'ochre' | 'green' }> = {
  no_property: { label: 'Signed up, no PG added', tone: 'red' },
  no_rooms: { label: 'PG added, no rooms/beds', tone: 'red' },
  no_tenants: { label: 'Beds ready, no tenants', tone: 'ochre' },
  no_bills: { label: 'Tenants added, no bills yet', tone: 'ochre' },
  pending_rent: { label: 'Rent pending this month', tone: 'ochre' },
  dormant: { label: 'Set up, but not opening the app', tone: 'ochre' },
  healthy: { label: 'Active and using it', tone: 'green' },
};

export type CheckinDraft = {
  stage: CheckinStage;
  /** One line for the admin: why this stage. */
  reason: string;
  subject: string;
  headline: string;
  body: string;
  ctaLabel: string;
  /** Console path the button opens, e.g. /setup/building. */
  ctaPath: string;
};

function daysBetween(fromIso: string, toIso: string): number {
  const a = Date.UTC(+fromIso.slice(0, 4), +fromIso.slice(5, 7) - 1, +fromIso.slice(8, 10));
  const b = Date.UTC(+toIso.slice(0, 4), +toIso.slice(5, 7) - 1, +toIso.slice(8, 10));
  return Math.round((b - a) / 86400000);
}

/** Last day the owner opened web or Android (YYYY-MM-DD), if known. */
export function lastActiveDay(c: Pick<OwnerCheckinContext, 'last_web_day' | 'last_mobile_day'>): string | null {
  const days = [c.last_web_day, c.last_mobile_day].filter(Boolean) as string[];
  return days.length ? days.sort().at(-1)!.slice(0, 10) : null;
}

export function daysSinceActive(c: OwnerCheckinContext): number | null {
  const last = lastActiveDay(c);
  return last ? daysBetween(last, c.today) : null;
}

export function checkinStage(c: OwnerCheckinContext): CheckinStage {
  if (c.buildings === 0) return 'no_property';
  if (c.beds === 0) return 'no_rooms';
  if (c.active_tenants === 0) return 'no_tenants';
  if (c.invoices_total === 0) return 'no_bills';
  const idle = daysSinceActive(c);
  if (idle !== null && idle >= 10) return 'dormant';
  if (c.pending_this_month > 0) return 'pending_rent';
  return 'healthy';
}

const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function firstName(c: Pick<OwnerCheckinContext, 'full_name' | 'email'>): string {
  const name = (c.full_name ?? '').trim().split(/\s+/)[0];
  if (name) return name.charAt(0).toUpperCase() + name.slice(1);
  return '';
}

function monthName(today: string): string {
  return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][
    Number(today.slice(5, 7)) - 1
  ];
}

/** Deterministic first draft. The admin edits it (or asks AI to rewrite) before sending. */
export function checkinDraft(c: OwnerCheckinContext): CheckinDraft {
  const stage = checkinStage(c);
  const name = firstName(c);
  const headline = name ? `Hi ${name}` : 'Hi there';
  const pg = c.first_building_name?.trim() || 'your PG';
  const since = c.days_since_signup <= 0 ? 'today' : c.days_since_signup === 1 ? 'yesterday' : `${c.days_since_signup} days ago`;
  const idle = daysSinceActive(c);

  switch (stage) {
    case 'no_property':
      return {
        stage,
        reason: `Signed up ${since}, no property added yet.`,
        subject: 'Your PG is 2 minutes away from going live',
        headline,
        body: [
          `You created your RunMyPG account ${since}, but your PG isn't added yet.`,
          `Add the PG name and your rooms — it takes about 2 minutes — and you'll see every empty and occupied bed on one screen, with rent bills ready every month.`,
          `Running tenants in Excel or a register today? Reply to this email with a photo or the sheet and we'll set it up for you, free.`,
        ].join('\n\n'),
        ctaLabel: 'Add your PG',
        ctaPath: '/setup/building',
      };
    case 'no_rooms':
      return {
        stage,
        reason: `${pg} added, but 0 rooms/beds.`,
        subject: `Add rooms to ${pg} and see every bed`,
        headline,
        body: [
          `${pg} is in RunMyPG — the next step is adding rooms and beds.`,
          `Type a room number and how many beds it has (single, double, triple sharing). Once that's done you get a live bed map: who is in which bed, and which beds are empty.`,
          `If you have many rooms, reply with the list and we'll add them for you.`,
        ].join('\n\n'),
        ctaLabel: 'Add rooms & beds',
        ctaPath: '/setup/rooms',
      };
    case 'no_tenants':
      return {
        stage,
        reason: `${plural(c.beds, 'bed')} set up, 0 tenants.`,
        subject: `${plural(c.beds, 'bed')} ready in ${pg} — add your tenants`,
        headline,
        body: [
          `${pg} has ${plural(c.beds, 'bed')} set up. Add your tenants and RunMyPG starts tracking rent, deposits and who is due — automatically.`,
          `Adding a tenant is one form: name, phone, rent and deposit. Already have them in Excel? Use Import & export to upload the whole list at once.`,
          `Stuck anywhere? Just reply — we'll help you finish setup.`,
        ].join('\n\n'),
        ctaLabel: 'Add your first tenant',
        ctaPath: '/tenant/new',
      };
    case 'no_bills':
      return {
        stage,
        reason: `${plural(c.active_tenants, 'tenant')} added, no rent bills generated.`,
        subject: `Create ${monthName(c.today)} rent bills for ${pg} in one click`,
        headline,
        body: [
          `You've added ${plural(c.active_tenants, 'active tenant')} — nice work.`,
          `Open Payments and tap "Generate bills": every tenant gets this month's rent bill. Then you see who has paid, who hasn't, and you can send a WhatsApp reminder from your own number in one tap.`,
          `Part payment? Record what they paid and the balance stays due — each payment gets a numbered receipt you can share.`,
        ].join('\n\n'),
        ctaLabel: 'Generate this month’s bills',
        ctaPath: '/bills',
      };
    case 'pending_rent':
      return {
        stage,
        reason: `${plural(c.pending_this_month, 'bill')} pending (${inr(c.pending_amount_this_month)}) this month.`,
        subject: `${inr(c.pending_amount_this_month)} rent still pending for ${monthName(c.today)}`,
        headline,
        body: [
          `${plural(c.pending_this_month, 'tenant')} in ${pg} still ${c.pending_this_month === 1 ? 'has' : 'have'} ${monthName(c.today)} rent pending — ${inr(c.pending_amount_this_month)} in total.`,
          `Open Payments to see the list. Each pending bill has a WhatsApp button that opens a ready reminder from your own number, and when someone pays (even part), mark it and share the receipt.`,
        ].join('\n\n'),
        ctaLabel: 'Open pending rent',
        ctaPath: '/bills',
      };
    case 'dormant':
      return {
        stage,
        reason: `Last opened ${idle} days ago.`,
        subject: `Quick check-in on ${pg}`,
        headline,
        body: [
          `It's been about ${plural(idle ?? 0, 'day')} since you last opened RunMyPG. ${pg} has ${plural(c.active_tenants, 'active tenant')}${c.pending_this_month > 0 ? ` and ${inr(c.pending_amount_this_month)} rent pending this month` : ''}.`,
          `Was something confusing or missing? Reply and tell me — even one line helps. We fix the things owners tell us about first.`,
        ].join('\n\n'),
        ctaLabel: 'Open your dashboard',
        ctaPath: '/dashboard',
      };
    default:
      return {
        stage,
        reason: `${plural(c.active_tenants, 'tenant')}, ${c.paid_this_month}/${c.invoices_this_month} bills paid this month.`,
        subject: `New in RunMyPG for ${pg}`,
        headline,
        body: [
          `Thanks for running ${pg} on RunMyPG.`,
          `A few things owners asked for are now live: part payments with numbered rent receipts, an enquiry list for people who call or visit, tenant documents (ID proof, agreement, police verification), and staff salary tracking.`,
          `What should we build next for you? Reply with one line.`,
        ].join('\n\n'),
        ctaLabel: 'Open your dashboard',
        ctaPath: '/dashboard',
      };
  }
}

/** Facts for the admin panel, in the order they matter. */
export function checkinFacts(c: OwnerCheckinContext): { label: string; value: string }[] {
  const last = lastActiveDay(c);
  const idle = daysSinceActive(c);
  return [
    { label: 'Signed up', value: c.days_since_signup <= 0 ? 'Today' : `${plural(c.days_since_signup, 'day')} ago` },
    { label: 'Last opened', value: last ? (idle === 0 ? 'Today' : `${plural(idle ?? 0, 'day')} ago`) : 'Not tracked' },
    { label: 'Web / app days (30d)', value: `${c.web_days_30} / ${c.mobile_days_30}` },
    { label: 'Properties', value: c.buildings ? `${c.buildings}${c.first_building_name ? ` · ${c.first_building_name}` : ''}` : '0' },
    { label: 'Beds', value: c.beds ? `${c.occupied_beds}/${c.beds} occupied` : '0' },
    { label: 'Active tenants', value: String(c.active_tenants) },
    {
      label: 'This month',
      value: c.invoices_this_month
        ? `${c.paid_this_month}/${c.invoices_this_month} paid · ${inr(c.pending_amount_this_month)} pending`
        : 'No bills yet',
    },
    { label: 'Android app', value: c.apk_status ?? 'Not requested' },
    { label: 'Open feedback', value: String(c.open_feedback) },
  ];
}
