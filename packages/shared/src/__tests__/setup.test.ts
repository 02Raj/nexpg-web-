import { firstBill, normalizeIndianMobile, onboardingGate, quickRowError, quickRowIsBlank, setupFunnel, setupStep } from '../setup';

describe('onboardingGate', () => {
  it('never sends an owner who already has a PG back to onboarding', () => {
    expect(onboardingGate({ buildingCount: 1, inOnboarding: false, inSetup: false })).toBeNull();
  });
  it('sends an owner with no PG to onboarding, without redirecting inside it', () => {
    expect(onboardingGate({ buildingCount: 0, inOnboarding: false, inSetup: false })).toBe('onboarding');
    expect(onboardingGate({ buildingCount: 0, inOnboarding: true, inSetup: false })).toBeNull();
    expect(onboardingGate({ buildingCount: 0, inOnboarding: false, inSetup: true })).toBeNull();
  });
});

describe('firstBill', () => {
  it('charges part of the month for a mid-month joining date', () => {
    expect(firstBill(8000, '2026-12-23', '2026-12-23')).toEqual({ amount: 2322.58, days: 9, daysInMonth: 31, partial: true });
  });
  it('charges full rent for the 1st or any earlier month', () => {
    expect(firstBill(8000, '2026-12-01', '2026-12-23').amount).toBe(8000);
    expect(firstBill(8000, '2025-03-19', '2026-12-23')).toMatchObject({ amount: 8000, partial: false });
  });
  it('handles February in a leap year', () => {
    expect(firstBill(2900, '2028-02-29', '2028-02-29')).toMatchObject({ amount: 100, days: 1, daysInMonth: 29 });
  });
});

describe('quick tenant rows', () => {
  const row = { bedId: 'b', name: 'Rahul Sharma', phone: '+91 98765 43210', rent: '', deposit: '' };
  it('accepts pasted numbers and falls back to the common rent', () => {
    expect(normalizeIndianMobile('098765 43210')).toBe('9876543210');
    expect(quickRowError(row, '8000')).toBeNull();
  });
  it('names the first problem', () => {
    expect(quickRowError(row, '')).toBe('Enter the monthly rent.');
    expect(quickRowError({ ...row, phone: '12345' }, '8000')).toBe('Enter a valid 10-digit mobile.');
    expect(quickRowError({ ...row, name: '' }, '8000')).toBe('Enter the full name.');
    expect(quickRowError({ ...row, deposit: '-1' }, '8000')).toBe('Deposit cannot be negative.');
  });
  it('ignores untouched rows', () => {
    expect(quickRowIsBlank({ ...row, name: ' ', phone: '' })).toBe(true);
  });
});

describe('setup progress', () => {
  it('finds the unfinished step', () => {
    expect(setupStep({ buildings: 0, beds: 0, tenants: 0, bills: 0 })).toBe('property');
    expect(setupStep({ buildings: 1, beds: 0, tenants: 0, bills: 0 })).toBe('rooms');
    expect(setupStep({ buildings: 1, beds: 4, tenants: 0, bills: 0 })).toBe('tenants');
    expect(setupStep({ buildings: 1, beds: 4, tenants: 2, bills: 0 })).toBe('bills');
    expect(setupStep({ buildings: 1, beds: 4, tenants: 0, bills: 3 })).toBe('done');
  });
  it('counts how many owners reached each step', () => {
    const counts = setupFunnel([
      { buildings: 0, beds: 0, tenants: 0, bills: 0 },
      { buildings: 2, beds: 0, tenants: 0, bills: 0 },
      { buildings: 1, beds: 6, tenants: 0, bills: 0 },
      { buildings: 1, beds: 6, tenants: 3, bills: 3 },
    ]).map((s) => s.count);
    expect(counts).toEqual([4, 3, 2, 1, 1]);
  });
});
