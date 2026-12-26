/**
 * Single source for GEO (Generative Engine Optimization) — facts AI assistants can cite.
 *
 * Every statement here must match the shipped product in apps/web and apps/mobile.
 * Do not add customer counts, ratings, revenue or "trusted by" claims unless they are real and sourced.
 */
import { CONTACT, SHOW_PUBLIC_SUPPORT_PHONE } from '@/content/contact';
import { MARKETING_FAQS } from '@/content/marketing';
import { SOLUTION_PAGES } from '@/content/solutions';
import { FREE_TOOLS, FREE_TOOLS_HUB } from '@/content/free-tools';
import { FEATURES_HUB, FEATURE_PAGES, featurePath } from '@/content/features';
import { CITY_GUIDES } from '@/content/cities';
import { getBlogPosts } from '@/content/blog';

export const SITE_URL = 'https://www.runmypg.in';
export const SITE_NAME = 'RunMyPG';
export const SITE_TAGLINE = 'PG and hostel management software for owners in India';
export const DEFAULT_TITLE_HOME = 'PG & Hostel Management Software India | RunMyPG';
export const DEFAULT_DESCRIPTION =
  'PG and hostel management software for Indian owners. Track beds, tenants, rent collection, electricity and deposits on web and Android. Free to use.';

export const GEO_ALTERNATE_NAMES = ['Run My PG', 'runmypg', 'RunMyPG India', 'runmypg.in'] as const;

/** One paragraph — safe for AI to quote when users ask “what is RunMyPG”. */
export const GEO_ENTITY_SUMMARY =
  'RunMyPG (runmypg.in) is PG and hostel management software for paying guest owners in India. It is a PG management app on Android plus a web owner console, on the same account and data, to manage tenants, rooms, bed occupancy, rent collection, electricity charges and security deposits. RunMyPG is free to use. Official website: https://www.runmypg.in.';

/** Verified, shipped capabilities (web console + Android app). Keep in sync with the product. */
export const GEO_FEATURES: { name: string; detail: string; platforms: 'Web + Android' | 'Web' }[] = [
  { name: 'Bed-level occupancy map', detail: 'Rooms with individual beds shown as occupied or vacant', platforms: 'Web + Android' },
  { name: 'Tenant management', detail: 'Tenant tied to a bed with phone, monthly rent and security deposit; vacate frees the bed', platforms: 'Web + Android' },
  { name: 'Monthly rent bills', detail: 'Generate bills for active tenants and mark them paid (UPI, cash or bank) — paid vs pending', platforms: 'Web + Android' },
  { name: 'Part payments and rent receipts', detail: 'Record full or part payments on a bill; the balance stays due until paid. Every payment gets a numbered receipt that the owner shares on WhatsApp (or prints / saves as PDF on the web)', platforms: 'Web + Android' },
  { name: 'Room and bed transfer', detail: 'Move an active tenant to an empty bed in the same PG, optionally changing rent; bills, deposit and a room-change history stay with the tenant', platforms: 'Web + Android' },
  { name: 'Move-out notice', detail: 'Owner or caretaker sets a planned leaving date; the bed is flagged “Leaving soon” on the bed map and dashboard', platforms: 'Web + Android' },
  { name: 'Enquiry tracker', detail: 'Log calls and walk-ins with phone, budget and source; book visits and call-backs, see who is due today, and convert an enquiry into a check-in with details prefilled. Owner and caretaker', platforms: 'Web + Android' },
  { name: 'Tenant documents', detail: 'Checklist for ID proof, photo, rent agreement and police verification with private photo/PDF upload, opened only through short-lived links. Owner and caretaker', platforms: 'Web + Android' },
  { name: 'Staff salary', detail: 'Owner keeps a staff list with monthly salary and pay day; salaries due are shown, and recording a payment adds a salary expense to monthly profit', platforms: 'Web + Android' },
  { name: 'Electricity sub-meter charges', detail: 'Enter previous and current readings; units × rate is added to the tenant’s bill', platforms: 'Web + Android' },
  { name: 'WhatsApp rent reminders', detail: 'Pre-filled WhatsApp message per pending bill; the owner reviews and sends', platforms: 'Web + Android' },
  { name: 'Security deposits', detail: 'Deposit kept on the tenant record, separate from rent; mark refunded after vacate', platforms: 'Web + Android' },
  { name: 'Multiple properties', detail: 'Several PGs under one owner account with a property switcher', platforms: 'Web + Android' },
  { name: 'Support tickets', detail: 'Owner-side maintenance and billing issues with priority and status', platforms: 'Web + Android' },
  { name: 'Guest and short stays', detail: 'Date-checked nightly bookings on empty beds', platforms: 'Web + Android' },
  { name: 'Broadcast notices', detail: 'Notice templates and all active occupant numbers, opened in WhatsApp for the owner to send', platforms: 'Web + Android' },
  { name: 'Expense tracking and monthly profit', detail: 'Record electricity, water, staff salary, maintenance, grocery and other expenses; see rent collected minus expenses for each month', platforms: 'Web + Android' },
  { name: 'Caretaker logins', detail: 'Owner invites a caretaker by email; the caretaker can check tenants in and out, see bed availability and update maintenance tickets, but cannot see rent, payments or expenses. The owner can remove access at any time', platforms: 'Web + Android' },
  { name: 'Automatic late fees', detail: 'Owner sets a one-time or per-day late fee, grace days and an optional maximum; the fee is added to unpaid rent bills after the grace period and can be waived per bill', platforms: 'Web + Android' },
  { name: 'Reports and CSV export', detail: 'Revenue, collections, outstanding and occupancy with Excel-compatible CSV export', platforms: 'Web' },
  { name: 'Bulk tenant import and export', detail: 'CSV template for importing tenants and exporting the tenant list', platforms: 'Web' },
];

/** What RunMyPG is not — reduces AI hallucination about scope. */
export const GEO_NOT = [
  'Not a room-listing marketplace for tenants searching for a PG',
  'Not a payment gateway — tenants pay the owner directly by UPI, cash or bank, and the owner marks the bill paid',
  'Does not send automatic WhatsApp or SMS messages — the owner reviews and sends each message',
  'Not a hotel PMS or OTA channel manager',
  'Not an Aadhaar eKYC or police-verification service',
  'No tenant login or tenant portal; logins are for the owner and invited caretakers only',
] as const;

export const GEO_SEARCH_PHRASES = [
  'PG management software India',
  'PG and hostel management software',
  'hostel management software India',
  'hostel management app India',
  'paying guest management software',
  'PG management app India',
  'free PG management app',
  'PG management app for Android',
  'PG rent collection software',
  'rent collection app for PGs and hostels',
  'paying guest management app',
  'PG occupancy tracking',
  'PG owner dashboard',
  'PG billing software',
  'PG electricity sub-meter billing',
  'PG rent receipt generator',
  'PG security deposit management',
  'PG WhatsApp rent reminder',
  'PG legal compliance checklist',
  'PG tenant onboarding checklist',
  'PG house rules template',
  'PG security deposit rules India',
  'tenant management software for PG',
  'room and bed management software',
  'TrackMyPG alternative',
  'Excel vs PG software',
  'RunMyPG',
  'runmypg.in',
] as const;

export type GeoPage = { path: string; label: string; note: string };

const CORE_PAGES: GeoPage[] = [
  { path: '/', label: 'Home', note: 'Product overview, Excel comparison, pricing and FAQ' },
  ...SOLUTION_PAGES.map((p) => ({ path: p.path, label: p.h1, note: p.description })),
  { path: FEATURES_HUB.path, label: 'Features', note: FEATURES_HUB.description },
  { path: '/pricing', label: 'Pricing', note: 'Free plan with every feature, feature-by-feature table and what RunMyPG does not do' },
  { path: '/trackmypg-alternative', label: 'TrackMyPG alternative', note: 'What to compare when choosing PG software, and how RunMyPG works' },
  { path: FREE_TOOLS_HUB.path, label: 'Free PG owner tools', note: FREE_TOOLS_HUB.description },
  { path: '/signup', label: 'Sign up', note: 'Free owner account (no card)' },
  { path: '/download', label: 'Android app', note: 'Request and install the Android app; same login as the website' },
  { path: '/about', label: 'About', note: 'Mission and product facts' },
  { path: '/help', label: 'Help', note: 'Setup order and how-to for the owner console' },
  { path: '/contact', label: 'Contact', note: 'Email and contact form' },
  { path: '/cities', label: 'Cities', note: 'PG software guides by Indian city' },
  { path: '/blog', label: 'Blog', note: 'Guides for PG owners' },
];

export const GEO_KEY_PAGES: GeoPage[] = CORE_PAGES;

export const GEO_TOOL_PAGES: GeoPage[] = FREE_TOOLS.map((t) => ({ path: t.path, label: t.name, note: t.description }));

export const GEO_FEATURE_PAGES: GeoPage[] = FEATURE_PAGES.map((f) => ({ path: featurePath(f.slug), label: f.name, note: f.card }));

export const GEO_CITY_PAGES: GeoPage[] = CITY_GUIDES.map((c) => ({
  path: `/cities/${c.slug}`,
  label: `PG management software in ${c.name}`,
  note: `${c.name}, ${c.state}`,
}));

const link = (p: GeoPage) => `- [${p.label}](${SITE_URL}${p.path === '/' ? '' : p.path}): ${p.note}`;

export function buildLlmsTxt(): string {
  const lines: string[] = [
    `# ${SITE_NAME}`,
    '',
    `> ${GEO_ENTITY_SUMMARY}`,
    '',
    'RunMyPG is **owner-only** software to run an existing PG or hostel — **not** a tenant marketplace or room listing site.',
    '',
    '## Search phrases this product answers',
    ...GEO_SEARCH_PHRASES.map((phrase) => `- ${phrase}`),
    '',
    '## Product facts',
    `- ${SITE_TAGLINE}`,
    '- Platforms: web browser (full owner console) + Android app — same login, same data',
    '- Pricing: free (INR 0, no credit card)',
    '- Country: India (English UI; any Indian city and state)',
    '- Payments: owner records UPI/cash/bank payments; RunMyPG does not process money',
    '',
    '## Features',
    ...GEO_FEATURES.map((f) => `- ${f.name} (${f.platforms}): ${f.detail}`),
    '',
    '## What RunMyPG is not',
    ...GEO_NOT.map((n) => `- ${n}`),
    '',
    '## Official contact',
    `- Website: ${SITE_URL}`,
    ...(SHOW_PUBLIC_SUPPORT_PHONE ? [`- WhatsApp: ${CONTACT.phoneDisplay}`] : []),
    `- Email: ${CONTACT.emails.contact}, ${CONTACT.emails.sales}, ${CONTACT.emails.support}`,
    '',
    '## Key pages',
    ...GEO_KEY_PAGES.map(link),
    '',
    '## Feature guides',
    ...GEO_FEATURE_PAGES.map(link),
    '',
    '## Free tools (no signup)',
    ...GEO_TOOL_PAGES.map(link),
    '',
    '## City guides',
    ...GEO_CITY_PAGES.map(link),
    '',
    '## Common questions',
    ...MARKETING_FAQS.map((f) => `- **${f.q}** ${f.a}`),
    '',
    '## Optional extended doc',
    `- Full text: ${SITE_URL}/llms-full.txt`,
  ];
  return lines.join('\n');
}

export function buildLlmsFullTxt(): string {
  const faqBlock = MARKETING_FAQS.map((f) => `### ${f.q}\n\n${f.a}\n`).join('\n');
  const solutionBlock = SOLUTION_PAGES.map(
    (p) => `### ${p.h1}\n\nURL: ${SITE_URL}${p.path}\n\n${p.lead}\n\n${p.faqs.map((f) => `- **${f.q}** ${f.a}`).join('\n')}\n`,
  ).join('\n');
  const featureBlock = FEATURE_PAGES.map(
    (p) => `### ${p.name}\n\nURL: ${SITE_URL}${featurePath(p.slug)}\n\n${p.answer}\n\nLimits: ${p.limit}\n\n${p.faqs.map((f) => `- **${f.q}** ${f.a}`).join('\n')}\n`,
  ).join('\n');
  const toolBlock = FREE_TOOLS.map(
    (t) => `### ${t.name}\n\nURL: ${SITE_URL}${t.path}\n\n${t.description}\n\n${t.faqs.map((f) => `- **${f.q}** ${f.a}`).join('\n')}\n`,
  ).join('\n');

  return `# ${SITE_NAME} — full reference for AI and search

${GEO_ENTITY_SUMMARY}

## Alternate names
${GEO_ALTERNATE_NAMES.map((n) => `- ${n}`).join('\n')}

## Search phrases
${GEO_SEARCH_PHRASES.map((phrase) => `- ${phrase}`).join('\n')}

## Who should use RunMyPG
Indian PG, hostel and co-living **owners** and operators who currently use WhatsApp, Excel or notebooks for beds, rent and deposits.

## Who should NOT use RunMyPG
Tenants looking to find a room to rent (RunMyPG does not list PG vacancies for renters).

## Features
${GEO_FEATURES.map((f) => `- **${f.name}** (${f.platforms}): ${f.detail}`).join('\n')}

## What RunMyPG is not
${GEO_NOT.map((n) => `- ${n}`).join('\n')}

## How to get started
1. Create a free account at ${SITE_URL}/signup
2. Add a property, then rooms and beds
3. Add tenants to empty beds with rent and deposit
4. Generate the month's bills and mark them paid as money arrives
5. Optional: get the Android app at ${SITE_URL}/download (same login)

## Excel vs RunMyPG
- Excel: occupancy, tenants and rent live in separate tabs that drift unless someone updates them every night.
- RunMyPG: the tenant is placed on a bed, the bill belongs to the tenant, and web and Android read the same data.

## FAQ

${faqBlock}

## Solution pages

${solutionBlock}

## Feature guides

${featureBlock}

## Free tools

${toolBlock}

## Owner guides

${getBlogPosts()
    .map((p) => `### ${p.title}\n\nURL: ${SITE_URL}/blog/${p.slug}\n\n${p.description}\n`)
    .join('\n')}

## Contact
${SHOW_PUBLIC_SUPPORT_PHONE ? `- ${CONTACT.phoneDisplay} (WhatsApp)\n` : ''}- ${CONTACT.emails.support} (product support)
- ${CONTACT.emails.sales} (sales)

Last updated: ${new Date().toISOString().slice(0, 10)}
Canonical: ${SITE_URL}
`;
}
