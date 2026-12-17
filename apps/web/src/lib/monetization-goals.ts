/**
 * Minimum targets before RunMyPG starts charging. Change the numbers here only.
 * Reasoning lives in docs/PRICING-AND-MONETIZATION.md.
 */

import type { PlatformDashboard } from '@/api/platform-admin';

/** Proposed paid price per occupied bed (₹/month), used only for the rough revenue estimate. */
export const PRICE_PER_OCCUPIED_BED = 10;

export type GoalKey = 'owners' | 'setup' | 'weekly' | 'tenants' | 'price_yes';

export type Goal = {
  key: GoalKey;
  label: string;
  why: string;
  target: number;
  /** Filled by hand on the goals page (stored in the browser). */
  manual?: boolean;
};

export const MONETIZATION_GOALS: Goal[] = [
  {
    key: 'owners',
    label: 'Owners signed up',
    why: 'Enough people know about RunMyPG and trust it with an account.',
    target: 100,
  },
  {
    key: 'setup',
    label: 'Owners who added a property',
    why: 'They got past setup, so the product is easy enough to start.',
    target: 40,
  },
  {
    key: 'weekly',
    label: 'Owners using it every week',
    why: 'Regular use is what people pay for. This is the most important number.',
    target: 20,
  },
  {
    key: 'tenants',
    label: 'Tenants managed (≈ occupied beds)',
    why: `At ₹${PRICE_PER_OCCUPIED_BED}/occupied bed this is the revenue base.`,
    target: 500,
  },
  {
    key: 'price_yes',
    label: 'Owners who said “yes” to the price',
    why: 'Ask active owners: “₹10 per filled bed, never more than ₹499 — okay?”',
    target: 5,
    manual: true,
  },
];

export function goalValues(d: PlatformDashboard | undefined, priceYes: number): Record<GoalKey, number> {
  return {
    owners: d?.active_owners ?? 0,
    setup: d?.owners_with_property ?? 0,
    // Web and app regulars can overlap, so the larger of the two is a safe lower bound.
    weekly: Math.max(d?.consistent_web_owners_7d ?? 0, d?.consistent_app_owners_7d ?? 0),
    tenants: d?.active_pg_tenants ?? 0,
    price_yes: priceYes,
  };
}

export function goalProgress(value: number, target: number): number {
  if (target <= 0) return 1;
  return Math.max(0, Math.min(1, value / target));
}

export function goalsMet(values: Record<GoalKey, number>): number {
  return MONETIZATION_GOALS.filter((g) => values[g.key] >= g.target).length;
}

/** Rough monthly revenue if everyone paid today (ignores the free 10-bed plan and the ₹499 cap). */
export function roughMonthlyRevenue(tenants: number): number {
  return tenants * PRICE_PER_OCCUPIED_BED;
}
