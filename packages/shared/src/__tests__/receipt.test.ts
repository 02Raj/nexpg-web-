import { receiptBalance, receiptNumber, receiptText, receiptWhatsAppUrl } from '../receipt';

const base = {
  receiptNo: 7,
  buildingName: 'Sharma PG',
  tenantName: 'Priya Rao',
  bedLabel: 'Room 102 · Bed A',
  period: '2026-12-01',
  amount: 5000,
  mode: 'upi' as const,
  paidOn: '2026-12-05',
  billTotal: 9000,
  paidToDate: 5000,
};

describe('receipt', () => {
  it('pads receipt numbers', () => {
    expect(receiptNumber(7)).toBe('#0007');
    expect(receiptNumber(12345)).toBe('#12345');
  });

  it('shows the balance for a part payment', () => {
    expect(receiptBalance(base)).toBe(4000);
    const text = receiptText(base);
    expect(text).toContain('#0007');
    expect(text).toContain('December 2026');
    expect(text).toContain('Balance due');
    expect(text).toContain('UPI');
  });

  it('says fully paid when nothing is due', () => {
    const text = receiptText({ ...base, amount: 4000, paidToDate: 9000 });
    expect(text).toContain('fully paid');
    expect(receiptBalance({ billTotal: 9000, paidToDate: 9500 })).toBe(0);
  });

  it('builds a WhatsApp link only for Indian mobiles', () => {
    expect(receiptWhatsAppUrl('9717088990', base)).toMatch(/^https:\/\/wa\.me\/919717088990\?text=/);
    expect(receiptWhatsAppUrl('12345', base)).toBeNull();
  });
});
