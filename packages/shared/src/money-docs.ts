/**
 * UPI pay links, tenant account statements and security-deposit documents.
 * Shared by the web console and the Android app so both produce the same numbers and messages.
 */
import type { DepositDeduction, InvoiceStatus, PaymentMode, SecurityStatus } from './database';

export const PUBLIC_SITE = 'https://www.runmypg.in';

const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n);
const round2 = (n: number) => Math.round(n * 100) / 100;
const day = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(
    new Date(`${iso.slice(0, 10)}T00:00:00+05:30`),
  );
const month = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(
    new Date(`${iso.slice(0, 10)}T00:00:00+05:30`),
  );
const modeLabel = (m: PaymentMode | null | undefined) => (m === 'upi' ? 'UPI' : m === 'bank' ? 'bank transfer' : m === 'cash' ? 'cash' : '');

/* ───────────── WhatsApp ───────────── */

/** wa.me link to an Indian mobile with the text pre-filled; null when the number is not usable. */
export function whatsAppUrl(phone: string | null | undefined, text: string): string | null {
  const digits = (phone ?? '').replace(/\D/g, '');
  const recipient = digits.length === 10 ? `91${digits}` : digits;
  if (recipient.length !== 12 || !recipient.startsWith('91')) return null;
  return `https://wa.me/${recipient}?text=${encodeURIComponent(text)}`;
}

/* ───────────── UPI ───────────── */

const UPI_RE = /^[A-Za-z0-9._-]{2,256}@[A-Za-z][A-Za-z0-9]{1,63}$/;

/** Trims and lower-cases a UPI ID; null when it does not look like name@bank. */
export function normaliseUpiId(raw: string | null | undefined): string | null {
  const v = (raw ?? '').trim().replace(/\s+/g, '').toLowerCase();
  return UPI_RE.test(v) ? v : null;
}

/** upi://pay deep link that opens any UPI app with the payee, amount and note filled in. */
export function upiPayUri(input: { upiId: string; payeeName: string; amount: number; note: string }): string {
  const q = [
    `pa=${encodeURIComponent(input.upiId)}`,
    `pn=${encodeURIComponent(input.payeeName.slice(0, 50))}`,
    `am=${round2(input.amount).toFixed(2)}`,
    'cu=INR',
    `tn=${encodeURIComponent(input.note.slice(0, 60))}`,
  ];
  return `upi://pay?${q.join('&')}`;
}

/** Public page where the tenant opens their UPI app for one bill. */
export function payPageUrl(token: string): string {
  return `${PUBLIC_SITE}/pay/${token}`;
}

/** Pay link for a bill, only when the PG has a UPI ID (otherwise the page has nothing to pay to). */
export function billPayUrl(building: { upi_id?: string | null } | null | undefined, invoice: { pay_token?: string | null }): string | null {
  return building?.upi_id && invoice.pay_token ? payPageUrl(invoice.pay_token) : null;
}

/** Match a resident by name or phone even when the phone number is formatted. */
export function matchesBillTenant(tenant: { full_name: string; phone?: string | null } | null, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (!query) return true;
  if (!tenant) return false;
  return tenant.full_name.toLowerCase().includes(query) ||
    (/^\+?[\d\s()-]+$/.test(query) && /\d/.test(query) &&
      (tenant.phone ?? '').replace(/\D/g, '').includes(query.replace(/\D/g, '')));
}

/* ───────────── Statement ───────────── */

export type StatementInvoice = {
  id: string;
  billing_period: string;
  amount: number;
  status: InvoiceStatus;
  amount_paid?: number | null;
  paid_at?: string | null;
  payment_mode?: PaymentMode | null;
};
export type StatementPayment = {
  invoice_id: string;
  amount: number;
  payment_mode: PaymentMode;
  paid_on: string;
  receipt_no: number;
};
export type StatementDeposit = {
  amount: number;
  status: SecurityStatus;
  refund_amount?: number | null;
  refunded_at?: string | null;
};

export type StatementRow = {
  date: string;
  kind: 'bill' | 'payment';
  label: string;
  debit: number;
  credit: number;
  balance: number;
};

export type Statement = {
  rows: StatementRow[];
  billed: number;
  paid: number;
  due: number;
  pendingMonths: { period: string; due: number }[];
};

/**
 * Bills (owed) and payments (received) in date order with a running balance.
 * Bills marked paid before part payments existed have no payment rows; their paid amount is shown as one entry.
 */
export function buildStatement(invoices: StatementInvoice[], payments: StatementPayment[]): Statement {
  type Raw = Omit<StatementRow, 'balance'> & { order: number };
  const raw: Raw[] = [];
  const pendingMonths: Statement['pendingMonths'] = [];
  for (const inv of invoices) {
    const amount = Number(inv.amount);
    raw.push({ date: inv.billing_period.slice(0, 10), kind: 'bill', label: `Rent bill · ${month(inv.billing_period)}`, debit: amount, credit: 0, order: 0 });
    const paidOnBill = inv.status === 'paid' ? amount : Number(inv.amount_paid ?? 0);
    const listed = payments.filter((p) => p.invoice_id === inv.id).reduce((s, p) => s + Number(p.amount), 0);
    const missing = round2(paidOnBill - listed);
    if (missing > 0) {
      const when = (inv.paid_at ?? inv.billing_period).slice(0, 10);
      raw.push({ date: when, kind: 'payment', label: `Paid${inv.payment_mode ? ` by ${modeLabel(inv.payment_mode)}` : ''} · ${month(inv.billing_period)}`, debit: 0, credit: missing, order: 1 });
    }
    const due = round2(Math.max(0, amount - paidOnBill));
    if (inv.status !== 'paid' && due > 0) pendingMonths.push({ period: inv.billing_period.slice(0, 10), due });
  }
  const known = new Set(invoices.map((i) => i.id));
  for (const p of payments) {
    if (!known.has(p.invoice_id)) continue;
    raw.push({
      date: p.paid_on.slice(0, 10),
      kind: 'payment',
      label: `Payment #${String(p.receipt_no).padStart(4, '0')} · ${modeLabel(p.payment_mode)}`,
      debit: 0,
      credit: Number(p.amount),
      order: 1,
    });
  }
  raw.sort((a, b) => (a.date === b.date ? a.order - b.order : a.date < b.date ? -1 : 1));
  let bal = 0;
  const rows = raw.map(({ order: _o, ...r }) => {
    bal = round2(bal + r.debit - r.credit);
    return { ...r, balance: bal };
  });
  const billed = round2(rows.reduce((s, r) => s + r.debit, 0));
  const paid = round2(rows.reduce((s, r) => s + r.credit, 0));
  pendingMonths.sort((a, b) => (a.period < b.period ? -1 : 1));
  const due = round2(pendingMonths.reduce((s, m) => s + m.due, 0));
  return { rows, billed, paid, due, pendingMonths };
}

export function depositLine(d: StatementDeposit | null | undefined): string | null {
  if (!d) return null;
  const amt = inr(Number(d.amount));
  if (d.status === 'refunded') {
    const back = d.refund_amount != null ? inr(Number(d.refund_amount)) : amt;
    return `Security deposit: ${amt}, refunded ${back}${d.refunded_at ? ` on ${day(d.refunded_at)}` : ''}`;
  }
  return `Security deposit: ${amt} ${d.status === 'refund_due' ? '(refund due)' : 'held'}`;
}

/** WhatsApp summary of a tenant's account. */
export function statementText(input: {
  buildingName: string;
  tenantName: string;
  bedLabel?: string;
  asOf: string;
  statement: Statement;
  deposit?: StatementDeposit | null;
  payUrl?: string | null;
}): string {
  const s = input.statement;
  const lines = [
    `*Account statement* — ${input.buildingName}`,
    `${input.tenantName}${input.bedLabel ? ` (${input.bedLabel})` : ''}, as on ${day(input.asOf)}`,
    '',
    `Total billed: ${inr(s.billed)}`,
    `Total paid: ${inr(s.paid)}`,
    s.due > 0 ? `*Balance due: ${inr(s.due)}*` : 'Balance due: nil. Thank you!',
  ];
  if (s.pendingMonths.length) {
    lines.push('', 'Pending:');
    for (const m of s.pendingMonths) lines.push(`• ${month(m.period)}: ${inr(m.due)}`);
  }
  const recent = s.rows.filter((r) => r.kind === 'payment').slice(-3).reverse();
  if (recent.length) {
    lines.push('', 'Recent payments:');
    for (const r of recent) lines.push(`• ${day(r.date)}: ${inr(r.credit)}`);
  }
  const dep = depositLine(input.deposit);
  if (dep) lines.push('', dep);
  if (s.due > 0 && input.payUrl) lines.push('', `Pay by UPI: ${input.payUrl}`);
  return lines.join('\n');
}

/* ───────────── Deposit documents ───────────── */

export function depositReceiptText(input: {
  buildingName: string;
  tenantName: string;
  bedLabel?: string;
  amount: number;
  receivedOn: string;
}): string {
  return [
    `*Security deposit receipt* — ${input.buildingName}`,
    `Received from: ${input.tenantName}${input.bedLabel ? ` (${input.bedLabel})` : ''}`,
    `Amount: ${inr(Number(input.amount))}`,
    `Received on: ${day(input.receivedOn)}`,
    'Refundable when you move out, after any pending dues or agreed deductions.',
  ].join('\n');
}

export function settlementTotals(amount: number, deductions: DepositDeduction[]) {
  const deducted = round2(deductions.reduce((s, d) => s + Number(d.amount), 0));
  return { deducted, refund: round2(Math.max(0, Number(amount) - deducted)) };
}

export const DEPOSIT_DEDUCTION_REASONS = ['Pending rent', 'Electricity dues', 'Damage / repairs', 'Cleaning', 'Key not returned', 'Short notice'];

export function reviewDepositDeductions(amount: number, rows: { label: string; amount: string }[]) {
  const deductions: DepositDeduction[] = [];
  for (const row of rows) {
    const label = row.label.trim();
    if (!label || !/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(row.amount) || !(Number(row.amount) > 0) || !Number.isFinite(Number(row.amount))) continue;
    deductions.push({ label, amount: Number(row.amount) });
  }
  const { deducted, refund } = settlementTotals(amount, deductions);
  const error = deductions.length !== rows.length
    ? 'Enter a reason and a positive amount with up to 2 decimal places for each deduction.'
    : deducted > amount ? 'Deductions cannot exceed the deposit.' : null;
  return { deductions, deducted, refund, error };
}

export function settlementText(input: {
  buildingName: string;
  tenantName: string;
  bedLabel?: string;
  amount: number;
  deductions: DepositDeduction[];
  refundAmount?: number | null;
  refundMode?: PaymentMode | null;
  refundedOn?: string | null;
  note?: string | null;
}): string {
  const { deducted, refund } = settlementTotals(input.amount, input.deductions);
  const back = input.refundAmount != null ? Number(input.refundAmount) : refund;
  const lines = [
    `*Deposit settlement* — ${input.buildingName}`,
    `${input.tenantName}${input.bedLabel ? ` (${input.bedLabel})` : ''}`,
    '',
    `Deposit: ${inr(Number(input.amount))}`,
  ];
  if (input.deductions.length) {
    lines.push('Deductions:');
    for (const d of input.deductions) lines.push(`• ${d.label}: ${inr(Number(d.amount))}`);
    lines.push(`Total deducted: ${inr(deducted)}`);
  } else {
    lines.push('Deductions: none');
  }
  lines.push(
    `*Refund: ${inr(back)}*${input.refundMode ? ` by ${modeLabel(input.refundMode)}` : ''}${input.refundedOn ? ` on ${day(input.refundedOn)}` : ''}`,
  );
  if (input.note) lines.push(`Note: ${input.note}`);
  return lines.join('\n');
}
