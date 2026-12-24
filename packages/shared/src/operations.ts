import type { Building, Expense, ExpenseCategory, LateFeeType, MonthlyInvoice } from './database';

/* ------------------------------------------------------------------------ */
/* Expenses                                                                  */
/* ------------------------------------------------------------------------ */

export const EXPENSE_CATEGORIES: ReadonlyArray<{ value: ExpenseCategory; label: string; hint: string }> = [
  { value: 'electricity', label: 'Electricity', hint: 'Bijli bill' },
  { value: 'water', label: 'Water', hint: 'Water bill, tanker, RO' },
  { value: 'salary', label: 'Staff salary', hint: 'Caretaker, cook, cleaner' },
  { value: 'maintenance', label: 'Maintenance', hint: 'Repairs, plumber, painting' },
  { value: 'groceries', label: 'Grocery / food', hint: 'Ration, vegetables, milk, gas' },
  { value: 'internet', label: 'Wi-Fi', hint: 'Internet, DTH' },
  { value: 'rent', label: 'Building rent', hint: 'Lease paid to landlord' },
  { value: 'other', label: 'Other', hint: 'Anything else' },
];

export function expenseCategoryLabel(category: ExpenseCategory | string) {
  return EXPENSE_CATEGORIES.find((c) => c.value === category)?.label ?? 'Other';
}

export type MonthlyProfitRow = {
  /** YYYY-MM */
  month: string;
  /** Rent received on bills of this month, part payments included. */
  collected: number;
  /** Rent still unpaid for bills of this month. */
  pending: number;
  expenses: number;
  /** collected − expenses */
  profit: number;
  byCategory: Partial<Record<ExpenseCategory, number>>;
};

/**
 * Month-by-month income vs expenses. Income is rent collected against that month's
 * bills (same basis as the Reports page); expenses use the date they were spent.
 */
export function monthlyProfit(
  invoices: Pick<MonthlyInvoice, 'billing_period' | 'amount' | 'status' | 'amount_paid'>[],
  expenses: Pick<Expense, 'spent_on' | 'amount' | 'category'>[],
): MonthlyProfitRow[] {
  const rows = new Map<string, MonthlyProfitRow>();
  const row = (month: string) => {
    let r = rows.get(month);
    if (!r) {
      r = { month, collected: 0, pending: 0, expenses: 0, profit: 0, byCategory: {} };
      rows.set(month, r);
    }
    return r;
  };
  for (const inv of invoices) {
    const r = row(inv.billing_period.slice(0, 7));
    const amount = Number(inv.amount);
    // A part-paid bill stays 'pending': what came in is collected, only the balance is pending.
    const received = inv.status === 'paid' ? amount : Number(inv.amount_paid ?? 0);
    r.collected += received;
    r.pending += Math.max(0, amount - received);
  }
  for (const exp of expenses) {
    const r = row(exp.spent_on.slice(0, 7));
    const amount = Number(exp.amount);
    r.expenses += amount;
    r.byCategory[exp.category] = (r.byCategory[exp.category] ?? 0) + amount;
  }
  return Array.from(rows.values())
    .map((r) => ({ ...r, profit: r.collected - r.expenses }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

/** First and last day (YYYY-MM-DD) of the month containing `isoDate`. */
export function monthRange(isoDate: string) {
  const [y, m] = isoDate.slice(0, 7).split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const mm = String(m).padStart(2, '0');
  return { start: `${y}-${mm}-01`, end: `${y}-${mm}-${String(last).padStart(2, '0')}` };
}

/** Shift a YYYY-MM-01 style date by whole months. */
export function addMonths(isoDate: string, delta: number) {
  const [y, m] = isoDate.slice(0, 7).split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

/* ------------------------------------------------------------------------ */
/* Late fees                                                                 */
/* ------------------------------------------------------------------------ */

export type LateFeeRules = {
  enabled: boolean;
  graceDays: number;
  type: LateFeeType;
  amount: number;
  cap: number | null;
};

export function lateFeeRulesOf(building: Partial<Building> | null | undefined): LateFeeRules {
  return {
    enabled: Boolean(building?.late_fee_enabled),
    graceDays: Number(building?.late_fee_grace_days ?? 5),
    type: building?.late_fee_type === 'per_day' ? 'per_day' : 'flat',
    amount: Number(building?.late_fee_amount ?? 0),
    cap: building?.late_fee_cap == null ? null : Number(building.late_fee_cap),
  };
}

export function validateLateFeeRules(rules: LateFeeRules): string | null {
  if (!rules.enabled) return null;
  if (!Number.isFinite(rules.amount) || rules.amount <= 0) return 'Enter the late fee amount.';
  if (rules.amount > 100000) return 'Late fee looks too high.';
  if (!Number.isInteger(rules.graceDays) || rules.graceDays < 0 || rules.graceDays > 28)
    return 'Grace days must be between 0 and 28.';
  if (rules.cap != null && (!Number.isFinite(rules.cap) || rules.cap <= 0)) return 'Maximum must be more than 0.';
  if (rules.type === 'per_day' && rules.cap != null && rules.cap < rules.amount)
    return 'Maximum should be at least one day’s fee.';
  return null;
}

/** Fee for a bill that is `daysLate` days past due + grace (0 or less means no fee). */
export function lateFeeFor(rules: LateFeeRules, daysLate: number) {
  if (!rules.enabled || rules.amount <= 0 || daysLate <= 0) return 0;
  let fee = rules.type === 'per_day' ? rules.amount * daysLate : rules.amount;
  if (rules.cap != null) fee = Math.min(fee, rules.cap);
  return Math.round(fee * 100) / 100;
}

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`;
}

function rupees(n: number) {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n)}`;
}

/** Plain-language rule, e.g. "₹100 once if rent is unpaid 5 days after the 5th". */
export function describeLateFee(rules: LateFeeRules, billingDate: number) {
  if (!rules.enabled || rules.amount <= 0) return 'Off';
  const grace = rules.graceDays === 0 ? 'right after' : `${rules.graceDays} day${rules.graceDays === 1 ? '' : 's'} after`;
  const base =
    rules.type === 'per_day'
      ? `${rupees(rules.amount)} per day if rent is unpaid ${grace} the ${ordinal(billingDate)}`
      : `${rupees(rules.amount)} once if rent is unpaid ${grace} the ${ordinal(billingDate)}`;
  return rules.cap != null && rules.type === 'per_day' ? `${base}, up to ${rupees(rules.cap)}` : base;
}

/**
 * A worked example for the settings screen, e.g.
 * "Rent due 5 Dec · still unpaid after 10 Dec → ₹100 late fee added on 11 Dec."
 */
export function lateFeeExample(rules: LateFeeRules, billingDate: number, monthLabelShort = 'Dec') {
  if (!rules.enabled || rules.amount <= 0) return null;
  const deadline = billingDate + rules.graceDays;
  const firstFeeDay = deadline + 1;
  const tenDaysFee = lateFeeFor(rules, 10);
  const head = `Rent due ${billingDate} ${monthLabelShort} · still unpaid after ${deadline} ${monthLabelShort}`;
  if (rules.type === 'flat') return `${head} → ${rupees(rules.amount)} late fee added on day ${firstFeeDay}.`;
  return `${head} → ${rupees(rules.amount)} per day from day ${firstFeeDay} (10 days late = ${rupees(tenDaysFee)}).`;
}

/* ------------------------------------------------------------------------ */
/* Caretakers                                                                */
/* ------------------------------------------------------------------------ */

export type BuildingRole = 'owner' | 'caretaker';

/** The signed-in user's role for a property: they own it, or were added as its caretaker. */
export function buildingRole(building: Pick<Building, 'owner_id'> | null | undefined, userId: string | null | undefined): BuildingRole {
  if (!building || !userId) return 'owner';
  return building.owner_id === userId ? 'owner' : 'caretaker';
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Message the owner sends on WhatsApp so the caretaker knows how to sign in. */
export function caretakerInviteMessage(input: { buildingName: string; email: string; caretakerName?: string }) {
  const hi = input.caretakerName?.trim() ? `Hi ${input.caretakerName.trim()}` : 'Hi';
  return (
    `${hi}, I have added you as caretaker for ${input.buildingName} on RunMyPG.\n\n` +
    `Sign in with this email: ${input.email.trim().toLowerCase()}\n` +
    `Web: https://www.runmypg.in/login\n` +
    `Use "Continue with Google", or create an account with the same email.\n\n` +
    `You can check in / check out tenants, see empty beds and update maintenance requests.`
  );
}

export function caretakerInviteWhatsAppUrl(message: string, phone?: string | null) {
  const digits = (phone ?? '').replace(/\D/g, '');
  const to = digits.length === 10 ? `91${digits}` : '';
  return `https://wa.me/${to}?text=${encodeURIComponent(message)}`;
}
