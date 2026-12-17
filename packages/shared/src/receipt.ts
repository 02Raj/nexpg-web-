import type { PaymentMode } from './database';

export type ReceiptInput = {
  receiptNo: number;
  buildingName: string;
  tenantName: string;
  bedLabel?: string;
  /** Bill month, as its first day: YYYY-MM-01. */
  period: string;
  amount: number;
  mode: PaymentMode;
  /** YYYY-MM-DD */
  paidOn: string;
  billTotal: number;
  /** Paid on this bill including this payment. */
  paidToDate: number;
};

const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(n);

export function receiptNumber(no: number): string {
  return `#${String(no).padStart(4, '0')}`;
}

export function paymentModeLabel(mode: PaymentMode): string {
  return mode === 'upi' ? 'UPI' : mode === 'bank' ? 'Bank transfer' : 'Cash';
}

export function receiptMonth(period: string): string {
  return new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(
    new Date(`${period.slice(0, 10)}T00:00:00+05:30`),
  );
}

export function receiptDate(day: string): string {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(
    new Date(`${day.slice(0, 10)}T00:00:00+05:30`),
  );
}

/** Balance still due on the bill after this payment (never negative). */
export function receiptBalance(input: Pick<ReceiptInput, 'billTotal' | 'paidToDate'>): number {
  return Math.max(0, Math.round((input.billTotal - input.paidToDate) * 100) / 100);
}

/** Plain-text receipt for WhatsApp / SMS. */
export function receiptText(input: ReceiptInput): string {
  const balance = receiptBalance(input);
  const lines = [
    `*Rent receipt ${receiptNumber(input.receiptNo)}* — ${input.buildingName}`,
    `Received from: ${input.tenantName}${input.bedLabel ? ` (${input.bedLabel})` : ''}`,
    `For: ${receiptMonth(input.period)} rent`,
    `Amount: ${inr(input.amount)} by ${paymentModeLabel(input.mode)} on ${receiptDate(input.paidOn)}`,
    balance > 0 ? `Balance due: ${inr(balance)} (bill ${inr(input.billTotal)})` : `Bill of ${inr(input.billTotal)} fully paid. Thank you!`,
  ];
  return lines.join('\n');
}

/** wa.me link with the receipt pre-filled; null when the phone is not a valid Indian mobile. */
export function receiptWhatsAppUrl(phone: string, input: ReceiptInput): string | null {
  const digits = phone.replace(/\D/g, '');
  const recipient = digits.length === 10 ? `91${digits}` : digits;
  if (recipient.length !== 12 || !recipient.startsWith('91')) return null;
  return `https://wa.me/${recipient}?text=${encodeURIComponent(receiptText(input))}`;
}
