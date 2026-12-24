import { BED_FEATURES } from './beds';
import { MONEY_FEATURES } from './money';
import { OPS_FEATURES } from './ops';
import { TEAM_FEATURES } from './team';
import type { FeaturePage } from './types';

export type { FeatureGroupId, FeaturePage } from './types';

export const FEATURES_HUB = {
  path: '/features',
  title: 'PG Management Software Features for Indian Owners',
  description:
    'Every RunMyPG feature explained: bed map, rent bills, part payments, sub-meter electricity, deposits, enquiries, caretaker login and monthly profit.',
};

/** One detailed page per shipped feature (a test keeps this in step with GEO_FEATURES). */
export const FEATURE_PAGES: FeaturePage[] = [...BED_FEATURES, ...MONEY_FEATURES, ...OPS_FEATURES, ...TEAM_FEATURES];

export const featurePath = (slug: string) => `/features/${slug}`;

export function getFeaturePage(slug: string): FeaturePage | undefined {
  return FEATURE_PAGES.find((f) => f.slug === slug);
}

export function getFeatureByName(name: string): FeaturePage | undefined {
  return FEATURE_PAGES.find((f) => f.name === name);
}

/** Why the product is shaped the way it is. Each point links to the page that proves it. */
export const BUILT_FOR_INDIA: { title: string; body: string; slug: string; link: string }[] = [
  {
    title: 'You rent beds, not flats',
    body: 'A 3-sharing room is three incomes. Every bed has its own tenant, rent and leaving date, so a half-empty room never hides as “occupied”.',
    slug: 'bed-occupancy-map',
    link: 'See the bed map',
  },
  {
    title: 'Rent comes in pieces',
    body: '₹4,000 by UPI today and the rest in cash on Friday. Record each part, keep the balance due and send a numbered receipt.',
    slug: 'part-payments-receipts',
    link: 'See part payments',
  },
  {
    title: 'Electricity is on a sub-meter',
    body: 'Enter two readings and your rate. The units and the amount go on the same bill as the rent, so there is less to argue about.',
    slug: 'electricity-billing',
    link: 'See electricity billing',
  },
  {
    title: 'People join on any date',
    body: 'Not everyone moves in on the 1st. The first bill covers only the days stayed, and the full rent starts the month after.',
    slug: 'rent-bills',
    link: 'See rent bills',
  },
  {
    title: 'WhatsApp is where tenants reply',
    body: 'Reminders, receipts and settlements open in your own WhatsApp with the text ready. Tenants do not have to install anything.',
    slug: 'whatsapp-rent-reminders',
    link: 'See WhatsApp reminders',
  },
  {
    title: 'A caretaker runs the building',
    body: 'They check people in, collect ID proof and log repairs from their own login. Your rent and profit stay with you.',
    slug: 'caretaker-login',
    link: 'See caretaker login',
  },
];

export const FEATURES_FAQS = [
  {
    q: 'Are all RunMyPG features free?',
    a: 'Yes. Every feature on this page is included in the free plan, with no credit card. If paid plans start later, the price will be published on the pricing page before any charge.',
  },
  {
    q: 'Which features work on the Android app?',
    a: 'All of them except reports with CSV export and bulk tenant import, which are on the website. Both use the same login and the same data.',
  },
  {
    q: 'Which features should I set up first?',
    a: 'Start with rooms, beds and tenants, then create this month’s bills. Add late fees, a caretaker and expenses once those are right.',
  },
  {
    q: 'Does RunMyPG have a tenant app?',
    a: 'No. Tenants get reminders, receipts and settlements from you on WhatsApp, so they have nothing to install.',
  },
  {
    q: 'Can I use RunMyPG for a hostel or co-living space?',
    a: 'Yes, if you rent by the bed and collect rent monthly. It is not hotel software and does not connect to booking sites.',
  },
];
