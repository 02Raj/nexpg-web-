import {
  addMonths,
  buildingRole,
  caretakerInviteMessage,
  caretakerInviteWhatsAppUrl,
  describeLateFee,
  lateFeeExample,
  lateFeeFor,
  lateFeeRulesOf,
  monthRange,
  monthlyProfit,
  validateLateFeeRules,
} from '../operations';

describe('monthlyProfit', () => {
  it('nets collected rent against expenses per month', () => {
    const rows = monthlyProfit(
      [
        { billing_period: '2026-11-01', amount: 8000, status: 'paid' },
        { billing_period: '2026-11-01', amount: 7000, status: 'pending' },
        { billing_period: '2026-12-01', amount: 9000, status: 'paid' },
      ],
      [
        { spent_on: '2026-11-03', amount: 2500, category: 'electricity' },
        { spent_on: '2026-11-20', amount: 1500, category: 'electricity' },
        { spent_on: '2026-11-21', amount: 6000, category: 'salary' },
        { spent_on: '2026-10-02', amount: 900, category: 'water' },
      ],
    );
    expect(rows.map((r) => r.month)).toEqual(['2026-10', '2026-11', '2026-12']);
    const nov = rows[1];
    expect(nov).toMatchObject({ collected: 8000, pending: 7000, expenses: 10000, profit: -2000 });
    expect(nov.byCategory).toEqual({ electricity: 4000, salary: 6000 });
    expect(rows[0].profit).toBe(-900);
    expect(rows[2].profit).toBe(9000);
  });

  it('counts part payments as collected and only the balance as pending', () => {
    const [row] = monthlyProfit(
      [
        { billing_period: '2026-12-01', amount: 8500, status: 'pending', amount_paid: 4000 },
        { billing_period: '2026-12-01', amount: 9000, status: 'paid', amount_paid: 9000 },
        { billing_period: '2026-12-01', amount: 7000, status: 'pending', amount_paid: 0 },
      ],
      [{ spent_on: '2026-12-05', amount: 3000, category: 'groceries' }],
    );
    expect(row).toMatchObject({ collected: 13000, pending: 11500, expenses: 3000, profit: 10000 });
  });
});

describe('month helpers', () => {
  it('handles month ends and year rollover', () => {
    expect(monthRange('2026-02-14')).toEqual({ start: '2026-02-01', end: '2026-02-28' });
    expect(monthRange('2028-02-01').end).toBe('2028-02-29');
    expect(addMonths('2026-12-01', 1)).toBe('2027-01-01');
    expect(addMonths('2026-01-01', -1)).toBe('2025-12-01');
  });
});

describe('late fees', () => {
  const flat = lateFeeRulesOf({ late_fee_enabled: true, late_fee_grace_days: 5, late_fee_type: 'flat', late_fee_amount: 200 });
  const daily = { ...flat, type: 'per_day' as const, amount: 50, cap: 500 };

  it('reads safe defaults from a property without rules', () => {
    expect(lateFeeRulesOf(null)).toEqual({ enabled: false, graceDays: 5, type: 'flat', amount: 0, cap: null });
  });

  it('charges a flat fee once and a per-day fee up to the cap', () => {
    expect(lateFeeFor(flat, 0)).toBe(0);
    expect(lateFeeFor(flat, 1)).toBe(200);
    expect(lateFeeFor(flat, 30)).toBe(200);
    expect(lateFeeFor(daily, 3)).toBe(150);
    expect(lateFeeFor(daily, 40)).toBe(500);
    expect(lateFeeFor({ ...flat, enabled: false }, 9)).toBe(0);
  });

  it('describes the rule in plain words with the spec example', () => {
    expect(describeLateFee(flat, 5)).toBe('₹200 once if rent is unpaid 5 days after the 5th');
    expect(describeLateFee(daily, 1)).toBe('₹50 per day if rent is unpaid 5 days after the 1st, up to ₹500');
    expect(describeLateFee({ ...flat, enabled: false }, 5)).toBe('Off');
    expect(lateFeeExample(flat, 5)).toBe('Rent due 5 Dec · still unpaid after 10 Dec → ₹200 late fee added on day 11.');
  });

  it('validates owner input', () => {
    expect(validateLateFeeRules({ ...flat, amount: 0 })).toMatch(/amount/);
    expect(validateLateFeeRules({ ...flat, graceDays: 40 })).toMatch(/Grace/);
    expect(validateLateFeeRules({ ...daily, cap: 20 })).toMatch(/Maximum/);
    expect(validateLateFeeRules({ ...flat, enabled: false, amount: 0 })).toBeNull();
    expect(validateLateFeeRules(flat)).toBeNull();
  });
});

describe('caretakers', () => {
  it('tells owner and caretaker apart', () => {
    expect(buildingRole({ owner_id: 'u1' }, 'u1')).toBe('owner');
    expect(buildingRole({ owner_id: 'u1' }, 'u2')).toBe('caretaker');
    expect(buildingRole(null, 'u2')).toBe('owner');
  });

  it('builds a WhatsApp invite with the login email', () => {
    const msg = caretakerInviteMessage({ buildingName: 'Green PG', email: ' Ravi@Example.com ', caretakerName: 'Ravi' });
    expect(msg).toContain('Hi Ravi');
    expect(msg).toContain('ravi@example.com');
    expect(caretakerInviteWhatsAppUrl(msg, '98765 43210')).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    expect(caretakerInviteWhatsAppUrl(msg)).toMatch(/^https:\/\/wa\.me\/\?text=/);
  });
});
