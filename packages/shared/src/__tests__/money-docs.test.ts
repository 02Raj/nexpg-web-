import {
  buildStatement,
  depositReceiptText,
  normaliseUpiId,
  payPageUrl,
  settlementText,
  settlementTotals,
  statementText,
  upiPayUri,
  whatsAppUrl,
} from '../money-docs';
import { rentReminderUrl } from '../reminder';

describe('UPI', () => {
  it('accepts name@bank IDs and rejects the rest', () => {
    expect(normaliseUpiId(' Ramesh.PG@OkAxis ')).toBe('ramesh.pg@okaxis');
    expect(normaliseUpiId('9876543210@ybl')).toBe('9876543210@ybl');
    expect(normaliseUpiId('ramesh')).toBeNull();
    expect(normaliseUpiId('a@1bank')).toBeNull();
    expect(normaliseUpiId('')).toBeNull();
  });

  it('builds an encoded upi://pay link with a fixed two-decimal amount', () => {
    const uri = upiPayUri({ upiId: 'green.pg@okaxis', payeeName: 'Green PG & Rooms', amount: 8500, note: 'Rent Dec 2026' });
    expect(uri).toBe('upi://pay?pa=green.pg%40okaxis&pn=Green%20PG%20%26%20Rooms&am=8500.00&cu=INR&tn=Rent%20Dec%202026');
  });

  it('points pay links at the public site', () => {
    expect(payPageUrl('abc')).toBe('https://www.runmypg.in/pay/abc');
  });
});

describe('rent reminder', () => {
  const base = { phone: '9876543210', tenantName: 'Asha', amount: 8500, period: '2026-11-01', buildingName: 'Green PG' };

  it('keeps the old message when the PG has no UPI ID', () => {
    const text = decodeURIComponent(rentReminderUrl(base)!);
    expect(text).toContain('Please pay using your usual method');
    expect(text).not.toContain('UPI');
  });

  it('adds the pay link and UPI ID when set', () => {
    const text = decodeURIComponent(rentReminderUrl({ ...base, payUrl: 'https://www.runmypg.in/pay/t1', upiId: 'green@okaxis' })!);
    expect(text).toContain('Pay by UPI here: https://www.runmypg.in/pay/t1');
    expect(text).toContain('UPI ID: green@okaxis');
  });
});

describe('statement', () => {
  const invoices = [
    { id: 'i1', billing_period: '2026-10-01', amount: 8000, status: 'paid' as const, amount_paid: 8000, paid_at: '2026-10-05T10:00:00Z', payment_mode: 'cash' as const },
    { id: 'i2', billing_period: '2026-11-01', amount: 8000, status: 'paid' as const, amount_paid: 8000 },
    { id: 'i3', billing_period: '2026-12-01', amount: 8500, status: 'pending' as const, amount_paid: 3000 },
  ];
  const payments = [
    { invoice_id: 'i2', amount: 5000, payment_mode: 'upi' as const, paid_on: '2026-11-03', receipt_no: 1 },
    { invoice_id: 'i2', amount: 3000, payment_mode: 'cash' as const, paid_on: '2026-11-10', receipt_no: 2 },
    { invoice_id: 'i3', amount: 3000, payment_mode: 'upi' as const, paid_on: '2026-12-04', receipt_no: 3 },
    { invoice_id: 'other', amount: 999, payment_mode: 'upi' as const, paid_on: '2026-12-04', receipt_no: 4 },
  ];

  it('runs a balance across bills and payments, including bills paid before receipts existed', () => {
    const s = buildStatement(invoices, payments);
    expect(s.billed).toBe(24500);
    expect(s.paid).toBe(19000);
    expect(s.due).toBe(5500);
    expect(s.pendingMonths).toEqual([{ period: '2026-12-01', due: 5500 }]);
    expect(s.rows.map((r) => r.balance)).toEqual([8000, 0, 8000, 3000, 0, 8500, 5500]);
    expect(s.rows[1]).toMatchObject({ kind: 'payment', credit: 8000, date: '2026-10-05' });
    expect(s.rows.some((r) => r.credit === 999)).toBe(false);
  });

  it('writes a WhatsApp summary with pending months, recent payments, deposit and pay link', () => {
    const s = buildStatement(invoices, payments);
    const text = statementText({
      buildingName: 'Green PG',
      tenantName: 'Asha',
      bedLabel: '101 · A',
      asOf: '2026-12-21',
      statement: s,
      deposit: { amount: 10000, status: 'held' },
      payUrl: 'https://www.runmypg.in/pay/t3',
    });
    expect(text).toContain('*Balance due: ₹5,500*');
    expect(text).toContain('• Dec 2026: ₹5,500');
    expect(text).toContain('Security deposit: ₹10,000 held');
    expect(text).toContain('Pay by UPI: https://www.runmypg.in/pay/t3');
  });

  it('says nil and drops the pay link when nothing is due', () => {
    const s = buildStatement(invoices.slice(0, 2), payments);
    const text = statementText({ buildingName: 'G', tenantName: 'A', asOf: '2026-12-21', statement: s, payUrl: 'x' });
    expect(text).toContain('Balance due: nil');
    expect(text).not.toContain('Pay by UPI');
  });
});

describe('deposit documents', () => {
  it('writes a deposit receipt', () => {
    const t = depositReceiptText({ buildingName: 'Green PG', tenantName: 'Asha', amount: 10000, receivedOn: '2026-10-01' });
    expect(t).toContain('*Security deposit receipt* — Green PG');
    expect(t).toContain('Amount: ₹10,000');
    expect(t).toContain('Received on: 1 Oct 2026');
  });

  it('itemises deductions and the refund', () => {
    const deductions = [
      { label: 'Broken chair', amount: 800 },
      { label: 'Pending electricity', amount: 450.5 },
    ];
    expect(settlementTotals(10000, deductions)).toEqual({ deducted: 1250.5, refund: 8749.5 });
    const t = settlementText({ buildingName: 'Green PG', tenantName: 'Asha', amount: 10000, deductions, refundMode: 'upi', refundedOn: '2026-12-20' });
    expect(t).toContain('• Broken chair: ₹800');
    expect(t).toContain('Total deducted: ₹1,250.5');
    expect(t).toContain('*Refund: ₹8,749.5* by UPI on 20 Dec 2026');
    expect(settlementText({ buildingName: 'G', tenantName: 'A', amount: 5000, deductions: [] })).toContain('Deductions: none');
  });

  it('only addresses valid Indian mobiles', () => {
    expect(whatsAppUrl('98765 43210', 'hi')).toBe('https://wa.me/919876543210?text=hi');
    expect(whatsAppUrl('12345', 'hi')).toBeNull();
    expect(whatsAppUrl(null, 'hi')).toBeNull();
  });
});
