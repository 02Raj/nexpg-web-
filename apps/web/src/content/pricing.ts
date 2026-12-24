import { featurePath, getFeatureByName } from './features';
import { GEO_FEATURES } from './geo';

/**
 * Pricing page content. Feature rows come from GEO_FEATURES (shipped features only), grouped here.
 * We never state another product's prices or features — the comparison column describes common
 * market patterns and tells readers to check any app's current pricing on its own website.
 */

export type FeatureGroup = { id: string; title: string; blurb: string; features: string[] };

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: 'beds',
    title: 'Beds & tenants',
    blurb: 'Know every bed, every tenant and who is leaving.',
    features: [
      'Bed-level occupancy map',
      'Tenant management',
      'Room and bed transfer',
      'Move-out notice',
      'Tenant documents',
      'Guest and short stays',
      'Bulk tenant import and export',
    ],
  },
  {
    id: 'money',
    title: 'Rent & money',
    blurb: 'Bills, receipts, electricity, late fees and deposits.',
    features: [
      'Monthly rent bills',
      'Part payments and rent receipts',
      'Electricity sub-meter charges',
      'Automatic late fees',
      'Security deposits',
      'WhatsApp rent reminders',
    ],
  },
  {
    id: 'ops',
    title: 'Running the PG',
    blurb: 'Enquiries, complaints, notices, staff and expenses.',
    features: [
      'Enquiry tracker',
      'Support tickets',
      'Broadcast notices',
      'Staff salary',
      'Expense tracking and monthly profit',
    ],
  },
  {
    id: 'team',
    title: 'Team, properties & reports',
    blurb: 'More buildings, a caretaker login and exports for your CA.',
    features: ['Multiple properties', 'Caretaker logins', 'Reports and CSV export'],
  },
];

export type PricingFeature = (typeof GEO_FEATURES)[number] & { group: string; href: string };

/** Every shipped feature with its group, in page order. */
export function pricingFeatures(): PricingFeature[] {
  const byName = new Map(GEO_FEATURES.map((f) => [f.name, f]));
  return FEATURE_GROUPS.flatMap((g) =>
    g.features.map((name) => {
      const f = byName.get(name);
      const page = getFeatureByName(name);
      if (!f || !page) throw new Error(`Unknown pricing feature: ${name}`);
      return { ...f, group: g.title, href: featurePath(page.slug) };
    }),
  );
}

export const PLAN_HIGHLIGHTS = [
  'Unlimited beds & rooms',
  'Multiple properties on one account',
  'Web console + Android app, same login',
  'Caretaker logins included',
  'Every feature — nothing locked',
  'No fee on rent you collect',
];

export const TRUST_POINTS = ['No credit card', 'No trial clock', 'No fee on rent', 'Nothing to renew'];

export type CostRow = { item: string; runmypg: string; typical: string };

export const COST_COMPARISON: CostRow[] = [
  { item: 'Monthly price', runmypg: '₹0', typical: 'A monthly or yearly fee, often by plan or number of properties' },
  { item: 'GST on the subscription', runmypg: 'None — there is no charge', typical: 'Usually added on top of the plan price' },
  { item: 'Trial', runmypg: 'No trial needed — free from day one', typical: 'Often a short trial, then payment' },
  { item: 'Card to sign up', runmypg: 'Not needed', typical: 'Often needed to start or continue' },
  { item: 'Properties', runmypg: 'Multiple properties on one account', typical: 'Often capped by plan' },
  { item: 'Beds and rooms', runmypg: 'Unlimited', typical: 'Varies by plan' },
  { item: 'WhatsApp reminders', runmypg: 'Pre-filled message for every pending bill', typical: 'Some apps sell reminder credits' },
  { item: 'Caretaker access', runmypg: 'Included', typical: 'Sometimes only on higher plans' },
  { item: 'Fee on rent collected', runmypg: 'None — tenants pay you directly', typical: 'Built-in payment gateways can charge a fee per payment' },
];

/** Honest scope, from GEO_NOT wording. */
export const NOT_INCLUDED = [
  { title: 'Not a payment gateway', body: 'Tenants pay you by UPI, cash or bank and you mark the bill paid — which is also why there is no fee on rent.' },
  { title: 'No automatic messages', body: 'Reminders and notices open in WhatsApp with the text ready; you review and send each one.' },
  { title: 'No tenant login', body: 'Logins are for owners and invited caretakers. Tenants get receipts and messages from you on WhatsApp.' },
  { title: 'Not a listing site', body: 'RunMyPG runs your PG; it does not list rooms for people searching for a PG.' },
];

export const PRICING_FAQS = [
  {
    q: 'Is RunMyPG really free?',
    a: 'Yes. Every owner feature is free, on the web and on Android, with no credit card and no trial period.',
  },
  {
    q: 'Will RunMyPG start charging later?',
    a: 'If paid plans start later, price and cancellation terms will be published on this page before any charge.',
  },
  {
    q: 'Is there a limit on beds, rooms or properties?',
    a: 'Beds and rooms are unlimited, and you can run multiple properties on one owner account with a property switcher.',
  },
  {
    q: 'Do I pay GST on RunMyPG?',
    a: 'No. There is no subscription charge, so there is nothing to add GST to.',
  },
  {
    q: 'Does RunMyPG take a fee on the rent I collect?',
    a: 'No. RunMyPG is not a payment gateway. Tenants pay you directly by UPI, cash or bank, and you mark the bill paid.',
  },
  {
    q: 'Do caretaker logins or the Android app cost extra?',
    a: 'No. Caretaker logins and the Android app are included. The app uses the same login and data as the website.',
  },
  {
    q: 'Can I take my data out?',
    a: 'Yes. On the web console you can export reports and the tenant list as Excel-compatible CSV files.',
  },
];
