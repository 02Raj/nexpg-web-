/** First-run setup rules shared by the web console and the mobile app. */

export type MobileGate = 'onboarding' | null;

/**
 * Where the signed-in app should send the owner. Only someone with no PG at all needs
 * onboarding: an owner who set up on the website must never be asked to create the PG again.
 */
export function onboardingGate(input: { buildingCount: number; inOnboarding: boolean; inSetup: boolean }): MobileGate {
  if (input.buildingCount > 0 || input.inOnboarding || input.inSetup) return null;
  return 'onboarding';
}

/** "+91 98765 43210", "098765 43210" and "9876543210" all become 9876543210. */
export function normalizeIndianMobile(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export const isIndianMobile = (value: string) => /^[6-9]\d{9}$/.test(value);

export const firstOfMonth = (isoDate: string) => `${isoDate.slice(0, 7)}-01`;

/**
 * This month's bill for a tenant, using the same day-based rule as the database
 * (nexpg_invoice_amount). Lets forms show the amount before the tenant is saved.
 */
export function firstBill(rent: number, joinDate: string, today: string) {
  const [year, month] = today.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const start = firstOfMonth(today);
  if (joinDate <= start) return { amount: rent, days: daysInMonth, daysInMonth, partial: false };
  const days = daysInMonth - Number(joinDate.slice(8, 10)) + 1;
  return { amount: Math.round((rent * days * 100) / daysInMonth) / 100, days, daysInMonth, partial: true };
}

export type QuickTenantRow = { bedId: string; name: string; phone: string; rent: string; deposit: string };

export const quickRowIsBlank = (row: QuickTenantRow) => !row.name.trim() && !row.phone.trim();

/** First problem in a started row, or null when it can be saved. */
export function quickRowError(row: QuickTenantRow, commonRent: string): string | null {
  const rent = Number(row.rent || commonRent);
  const deposit = Number(row.deposit || 0);
  if (row.name.trim().length < 2) return 'Enter the full name.';
  if (!isIndianMobile(normalizeIndianMobile(row.phone))) return 'Enter a valid 10-digit mobile.';
  if (!Number.isFinite(rent) || rent <= 0) return 'Enter the monthly rent.';
  if (!Number.isFinite(deposit) || deposit < 0) return 'Deposit cannot be negative.';
  return null;
}

export type SetupCounts = { buildings: number; beds: number; tenants: number; bills: number };
export type SetupStep = 'property' | 'rooms' | 'tenants' | 'bills' | 'done';

/** The first step this owner has not finished. */
export function setupStep(c: SetupCounts): SetupStep {
  if (c.buildings === 0) return 'property';
  if (c.beds === 0) return 'rooms';
  // Bills outlive tenants who moved out, so a billed owner is past the tenant step.
  if (c.tenants === 0 && c.bills === 0) return 'tenants';
  if (c.bills === 0) return 'bills';
  return 'done';
}

/** How many owners reached each step. */
export function setupFunnel(rows: SetupCounts[]) {
  const order: SetupStep[] = ['property', 'rooms', 'tenants', 'bills', 'done'];
  const reached = (step: SetupStep) => rows.filter((r) => order.indexOf(setupStep(r)) > order.indexOf(step)).length;
  return [
    { label: 'Signed up', count: rows.length },
    { label: 'Added a PG', count: reached('property') },
    { label: 'Added beds', count: reached('rooms') },
    { label: 'Added a tenant', count: reached('tenants') },
    { label: 'Created a bill', count: reached('bills') },
  ];
}
