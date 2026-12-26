import { FEATURE_POSTS } from './blog-feature-posts';
import { INTENT_POSTS } from './blog-intent-posts';
import { RANKING_POSTS } from './blog-ranking-posts';
import { RESEARCH_POSTS } from './blog-research-posts';

export const BLOG_CATEGORIES = ['All', 'Guides', 'Operations', 'Rent & Bills'] as const;

export type BlogCategory = Exclude<(typeof BLOG_CATEGORIES)[number], 'All'>;

/**
 * Text in blocks may use **bold** and [label](/internal-path) — rendered by BlogText.
 * `checklist` renders with tick marks; `note` is a highlighted callout; `table` is a simple grid.
 */
export type BlogBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'checklist'; items: string[] }
  | { type: 'note'; text: string }
  | { type: 'table'; head: string[]; rows: string[][] };

export type BlogFaq = { q: string; a: string };

export type BlogCover = 'guides' | 'operations' | 'rent-bills' | 'building';

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  category: BlogCategory;
  date: string;
  readMins: number;
  /** Optional "Quick answer / key points" box shown above the article body. */
  keyPoints?: string[];
  /** Optional FAQ accordion (also emitted as FAQPage JSON-LD). */
  faqs?: BlogFaq[];
  /** Cover photo; defaults by category. */
  cover?: BlogCover;
  blocks: BlogBlock[];
};

const CATEGORY_COVER: Record<BlogCategory, BlogCover> = {
  Guides: 'guides',
  Operations: 'operations',
  'Rent & Bills': 'rent-bills',
};

export const COVER_ALT: Record<BlogCover, string> = {
  guides: 'PG owner checking his phone at the reception desk',
  operations: 'Caretaker checking a clean twin-sharing PG room',
  'rent-bills': 'PG owner working out rent with a phone and calculator',
  building: 'Students walking into a modern PG building',
};

export function getPostCover(post: Pick<BlogPost, 'cover' | 'category'>): { src: string; alt: string } {
  const key = post.cover ?? CATEGORY_COVER[post.category];
  return { src: `/blog/covers/${key}.jpg`, alt: COVER_ALT[key] };
}

export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/\*\*|\[|\]\([^)]*\)/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

/** Words in a post, for read-time estimates and tests. */
export function postWordCount(post: BlogPost): number {
  const parts: string[] = [...(post.keyPoints ?? []), ...(post.faqs ?? []).flatMap((f) => [f.q, f.a])];
  for (const b of post.blocks) {
    if ('text' in b) parts.push(b.text);
    if ('items' in b) parts.push(...b.items);
    if (b.type === 'table') parts.push(...b.head, ...b.rows.flat());
  }
  return parts.join(' ').split(/\s+/).filter(Boolean).length;
}

export const BLOG_POSTS: BlogPost[] = [
  ...RANKING_POSTS,
  ...RESEARCH_POSTS,
  ...FEATURE_POSTS,
  ...INTENT_POSTS,
  {
    slug: 'pg-electricity-submeter-billing-guide',
    title: 'PG electricity sub-meter billing: units, rate and fair split',
    description:
      'How PG owners calculate sub-meter units, set a rate from the DISCOM bill, split a shared room, and add each tenant share to the monthly rent bill.',
    category: 'Rent & Bills',
    date: '2026-12-26',
    readMins: 10,
    keyPoints: [
      '**Units used = current reading minus previous reading.** Multiply by your per-unit rate to get the room charge.',
      '**Read every meter on the same date each month**, photograph the display, and keep the previous reading for next month.',
      '**Split a shared room by a written rule:** equal shares, or days stayed if someone joined mid-month.',
      '**Set the rate from your own DISCOM bill.** Tariffs differ by state. Do not copy a rate from another city.',
      '**RunMyPG adds electricity to one tenant bill** from previous reading, current reading and your rate. It does not read the meter for you.',
    ],
    blocks: [
      {
        type: 'p',
        text: 'Short answer: bill PG electricity from a room sub-meter. Read the meter on a fixed date, subtract last month\'s reading, multiply units by a rate you can explain from your DISCOM bill, split the room charge among the people who stayed there, and add each person\'s share to that month\'s rent bill.',
      },
      {
        type: 'p',
        text: 'A flat EB charge is simpler, and it fails as soon as one AC room runs all night. A notebook of readings fails when the caretaker loses the page. The monthly method below uses a worked example. Tariff rules differ by state, so confirm any resale or recovery question with your DISCOM.',
      },
      { type: 'h2', text: 'Which electricity method should a PG use?' },
      {
        type: 'table',
        head: ['Method', 'How it works', 'Where it breaks'],
        rows: [
          ['Fixed charge in rent', 'A flat EB amount per bed, or electricity included in rent', 'AC rooms and heavy users are subsidised by everyone else'],
          ['Split the main bill', 'The building DISCOM bill is divided per bed', 'Common-area use and one heater land on every tenant'],
          ['Room sub-meter', 'Each room pays units used times the rate', 'Needs meters, a reading date and a written split rule'],
        ],
      },
      {
        type: 'p',
        text: 'Many owners mix methods: a modest fixed amount for non-AC rooms, and sub-meter billing for AC rooms. Write the method into the agreement and house rules before move-in. Changing the method mid-stay is what starts the argument. A sample rules list is in the [PG house rules template](/blog/pg-house-rules-template).',
      },
      { type: 'h2', text: 'How do you calculate a sub-meter bill?' },
      {
        type: 'ol',
        items: [
          'Fix a reading date, for example the 1st, or the day the DISCOM reads the main meter.',
          'Note the previous and current reading for each room in units.',
          'Units used = current reading minus previous reading.',
          'Room charge = units used times your per-unit rate.',
          'Each tenant share = room charge divided by the people sharing that room, unless your written rule uses days stayed.',
          'Add each share to that tenant\'s rent bill and keep the readings.',
        ],
      },
      {
        type: 'p',
        text: 'Worked example with made-up numbers, only to show the maths. Rate: ₹8 per unit.',
      },
      {
        type: 'table',
        head: ['Room', 'Previous', 'Current', 'Units', 'Room charge', 'People', 'Each pays'],
        rows: [
          ['101, 3-sharing, non-AC', '4,210', '4,390', '180', '₹1,440', '3', '₹480'],
          ['102, 2-sharing, non-AC', '2,875', '2,975', '100', '₹800', '2', '₹400'],
          ['204, 2-sharing, AC', '1,250', '1,610', '360', '₹2,880', '2', '₹1,440'],
          ['205, single, AC', '980', '1,220', '240', '₹1,920', '1', '₹1,920'],
        ],
      },
      {
        type: 'p',
        text: 'Under a flat ₹600 per bed, room 204 would have paid ₹1,200 for usage that costs ₹2,880 in this example. The non-AC rooms would have covered the gap. Try your own readings in the free [electricity bill calculator](/free-tools/pg-electricity-bill-calculator).',
      },
      { type: 'h2', text: 'What rate can a PG owner charge?' },
      {
        type: 'p',
        text: 'Use a rate you can show from your own bill. State electricity commissions set tariffs, so the unit rate, fixed charges and duty differ by DISCOM. Add up what you actually paid for the month, divide by the units on that bill if you need an effective rate, and do not pad the number to make a profit on electricity.',
      },
      {
        type: 'p',
        text: 'If a tenant asks why the rate is ₹9 and not the slab printed in a news article from another state, show last month\'s DISCOM bill. Keep common-area power out of the room rate. Either include corridor and pump use in rent, or split that common amount equally and label it as common-area electricity.',
      },
      { type: 'h2', text: 'How do you split electricity when someone joins mid-month?' },
      {
        type: 'p',
        text: 'Write the rule before the first mid-month join. Two rules are easy to explain. Take a fresh reading on the joining day and bill the two periods separately. Or charge a part-month resident a share by days stayed. An equal split for anyone who stayed even one night is simpler, and some tenants will call it unfair. Pick one rule and keep it.',
      },
      {
        type: 'ul',
        items: [
          'Photograph the meter on joining day if you bill by period.',
          'If a tenant changes rooms, close the old room reading and open the new one the same day.',
          'Check a sudden jump before you bill. A misread digit or a faulty geyser shows up as a spike.',
        ],
      },
      { type: 'h2', text: 'What should the tenant see on the bill?' },
      {
        type: 'p',
        text: 'Show previous reading, current reading, units, rate and the person\'s share. A single line that says "EB ₹740" is what tenants dispute. Collect electricity with rent, on the same bill, so people do not pay rent and skip the meter charge.',
      },
      {
        type: 'p',
        text: 'Issue a receipt for the payment. The free [rent receipt generator](/free-tools/pg-rent-receipt-generator) can show the month and amount. If the bill is still pending after the due date, send a reminder yourself. RunMyPG opens a pre-filled WhatsApp message. You review and send it.',
      },
      { type: 'h2', text: 'How does RunMyPG add sub-meter charges?' },
      {
        type: 'p',
        text: 'On a tenant\'s monthly bill, choose the sub-meter charge. Enter the previous reading, today\'s reading and your rate. RunMyPG calculates units and amount, and writes a label such as electricity units and rate on that bill. The charge sits with rent, so paid versus pending includes electricity.',
      },
      {
        type: 'ul',
        items: [
          'The charge is added to **one tenant\'s bill**. If three people share a room, work out each share first, then enter that person\'s units or amount.',
          'You can also add a custom charge, such as a geyser repair, on one bill.',
          'Part payments are allowed. The balance stays due until the bill is cleared.',
          'Caretakers cannot see rent or payments. Meter billing stays with the owner.',
        ],
      },
      {
        type: 'p',
        text: 'RunMyPG does not connect to the meter or the DISCOM. You read the units. See [PG rent collection software](/pg-rent-collection-software) for bills, receipts and pending amounts.',
      },
      { type: 'h2', text: 'Monthly meter checklist' },
      {
        type: 'checklist',
        items: [
          'Every room meter read on the same date.',
          'Photo of each reading stored with the month.',
          'Previous reading carried forward from last month, not guessed.',
          'Rate matches the rule in the agreement.',
          'Shared-room split follows the written rule.',
          'Each tenant share added to that tenant\'s bill before reminders go out.',
        ],
      },
    ],
    faqs: [
      {
        q: 'How do I calculate PG electricity from a sub-meter?',
        a: 'Subtract the previous reading from the current reading to get units. Multiply by your rate. Split the room charge among the people who stayed in that room.',
      },
      {
        q: 'Should AC and non-AC rooms pay the same flat EB charge?',
        a: 'A flat charge is simple and usually unfair once AC use differs. Sub-meter billing charges each room for the units it used.',
      },
      {
        q: 'What per-unit rate should a PG charge?',
        a: 'A rate you can explain from your own DISCOM bill. Tariffs differ by state. Do not copy a rate from another city, and do not pad the rate for profit.',
      },
      {
        q: 'Does RunMyPG split a room meter across tenants automatically?',
        a: 'No. Enter the charge on each tenant\'s bill. Work out each person\'s share first, then add it with the readings and rate.',
      },
      {
        q: 'Can electricity be collected separately from rent?',
        a: 'You can, but unpaid meter charges pile up. Adding the share to the monthly rent bill keeps one pending amount per tenant.',
      },
      {
        q: 'Does RunMyPG send electricity reminders automatically?',
        a: 'No. It opens a pre-filled WhatsApp message for a pending bill. You review and send it.',
      },
    ],
  },
  {
    slug: 'pg-short-stay-guest-booking-management',
    title: 'Short-Stay & Nightly PG Guest Bookings: How to Track',
    description:
      'Manage short-stay interns, visiting parents, and nightly PG guests without messing up your monthly bed occupancy or rent ledger.',
    category: 'Operations',
    date: '2026-12-17',
    readMins: 4,
    blocks: [
      {
        type: 'p',
        text: 'Many PGs near colleges and IT parks get short-stay requests for 3 to 10 nights—interns, exam candidates, or visiting parents. Mixing them into your monthly rent register creates confusion and double-booked beds.',
      },
      {
        type: 'h2',
        text: 'Keep nightly stays separate from monthly tenants',
      },
      {
        type: 'ul',
        items: [
          'Track check-in and check-out dates explicitly so a bed is never promised to two people at once.',
          'Record nightly rate and advance payment separately from monthly security deposits.',
          'Let your caretaker view and book guest stays without exposing full monthly rent financials.',
        ],
      },
      {
        type: 'h2',
        text: 'Track guest stays in RunMyPG',
      },
      {
        type: 'p',
        text: 'RunMyPG includes date-checked guest stay bookings on both web and Android, so your bed map stays accurate and your caretaker can handle check-ins smoothly.',
      },
    ],
  },
  {
    slug: 'pg-owner-android-app',
    title: 'PG owner app on Android: occupancy and rent when you are at the gate',
    description:
      'Why PG owners need the same occupancy and rent data on the phone as on the laptop — and how RunMyPG’s Android app uses the same login as the website.',
    category: 'Operations',
    date: '2026-09-30',
    readMins: 6,
    blocks: [
      {
        type: 'p',
        text: 'The empty bed is discovered in the corridor, not in a spreadsheet at 11pm. If occupancy lives only on a laptop at home, the caretaker invents a second system — usually WhatsApp. A PG owner app is useful only when it is the same account as the desk, not a separate toy.',
      },
      {
        type: 'h2',
        text: 'What to do on the phone (and what to leave for the desk)',
      },
      {
        type: 'ul',
        items: [
          'On site: check which beds are empty, open a tenant, mark rent paid when cash or UPI lands',
          'On site: start add-tenant from an empty bed so the map cannot lie',
          'At the desk: set up the building, rooms, billing day, and review the month’s pending list',
        ],
      },
      {
        type: 'h2',
        text: 'Same login, optional app',
      },
      {
        type: 'p',
        text: 'RunMyPG’s website is the full owner console. The Android app is for rounds. You request the APK from the download page when you are signed in, then install and use the same email. You do not need the app to run the PG — you need it when you are standing at the lock.',
      },
      {
        type: 'h2',
        text: 'It is not a tenant marketplace app',
      },
      {
        type: 'p',
        text: 'Tenants do not browse beds on RunMyPG. This is owner software. If someone searches “PG owner app India” meaning “find me a room”, they are in the wrong product — and you should not pretend otherwise in listings or ads.',
      },
    ],
  },
  {
    slug: 'how-to-fill-pg-vacant-rooms',
    title: 'How to Fill Vacant PG Rooms Fast (7 Fixes for Owners)',
    description:
      'Practical guide for Indian PG owners: find why beds stay empty, speed up tenant move-ins, and boost occupancy without guesswork.',
    category: 'Guides',
    date: '2026-09-13',
    readMins: 9,
    blocks: [
      {
        type: 'p',
        text: 'An empty bed is not “bad luck”. It is rent you already lost today. Most owners feel the pain — WhatsApp full of enquiries but no move-ins, or one floor always half empty — and the fix is rarely “build more rooms”. It is seeing why tenants say no, how fast you refill after checkout, and whether your price and promise match what is actually on site.',
      },
      {
        type: 'h2',
        text: 'Why PG owners struggle (and it is not only “market slow”)',
      },
      {
        type: 'ul',
        items: [
          'You do not know exact vacancy — you find out when someone asks “any bed?” and you walk the floor',
          'Checkout to new tenant takes too long: paint, cleaning, broker delay, or deposit arguments',
          'Rent is right for you but high for the room quality or location tenants compare you to',
          'Photos and listing say “premium”; visit shows shared bathroom issues, Wi‑Fi down, or strict rules surprise',
          'Enquiries come from wrong segment — family callers for a boys PG, or interns for a corporate hostel',
          'One bad review or neighbour complaint scares off repeat referrals',
          'Seasonality: colleges, IT parks, and exam months empty beds in waves — you treat every month the same',
        ],
      },
      {
        type: 'h2',
        text: 'Step 1: Count vacancy honestly, every week',
      },
      {
        type: 'p',
        text: 'Before marketing, write down: total beds, occupied, empty, and “reserved but not moved in”. If that number lives in three places — caretaker’s head, a sheet, and a group chat — you will overestimate how full you are. Weekly, ask: which rooms have been empty more than 14 days? Those need a plan, not another generic post.',
      },
      {
        type: 'ul',
        items: [
          'Mark checkout date the day the tenant leaves — not when you remember to update',
          'Note why the last tenant left (job change, price, food, commute) — patterns show up after five exits',
          'Split vacancy by room type: single vs sharing often empty for different reasons',
        ],
      },
      {
        type: 'h2',
        text: 'Step 2: Fix the reasons tenants walk away',
      },
      {
        type: 'p',
        text: 'Walk your building like a new tenant. Same route they take from the gate to the room. Smell, lighting, lock, water pressure, and how the caretaker speaks matter as much as rent.',
      },
      {
        type: 'ul',
        items: [
          'Price: compare two nearby PGs with similar food and AC — adjust sharing rent before single',
          'Trust: show deposit rules and notice period upfront; hidden charges kill word-of-mouth',
          'Food: if you promise meals, keep timing stable; if you do not, say so clearly in the listing',
          'Photos: real room photos beat stock images; update after you repaint or add furniture',
          'Rules: visitors, timing, smoking — state them before visit so serious tenants self-filter',
          'Maintenance: fix leaking taps and broken locks before listing “immediate move-in”',
        ],
      },
      {
        type: 'h2',
        text: 'Step 3: Fill faster — reduce days between tenants',
      },
      {
        type: 'p',
        text: 'Every empty day is the same cost whether you advertise or not. Owners who stay fuller treat checkout like a small project: clean, minor repair, re-list within 48 hours, broker or referral message the same week.',
      },
      {
        type: 'ul',
        items: [
          'Keep a short “ready to show” checklist: cleaned, mattress cover, working fan/AC, Wi‑Fi password ready',
          'Tell past tenants you have a bed — many workplaces have newcomers; offer a small referral thank-you if policy allows',
          'Use brokers where they work for your segment, but track which broker actually sends move-ins, not only calls',
          'List on maps and local search with correct pin, phone, and “single / double / triple” clarity',
          'Reply to enquiries in hours, not days; first serious visit often goes to whoever confirms slot first',
        ],
      },
      {
        type: 'h2',
        text: 'Step 4: Grow occupancy without opening a second building too early',
      },
      {
        type: 'p',
        text: 'Growth for most owners means higher fill rate on existing beds first, then add rooms or a second property when the first runs above ~85% for months — not when one floor is empty and you already struggle to follow up leads.',
      },
      {
        type: 'ul',
        items: [
          'Corporate tie-ups: one HR contact at a nearby company beats ten random online leads',
          'Student cycles: start outreach 3–4 weeks before college intake in your city',
          'Retention: a tenant who stays 11 months beats chasing twelve new ones — listen at renewal time',
          'Mix of tenure: some monthly, some longer lock-in — but do not block quick move-in for rigid rules',
          'Second PG only when one dashboard of beds, rent and deposits is under control — not duplicated chaos',
        ],
      },
      {
        type: 'h2',
        text: 'Where software helps (and where it does not)',
      },
      {
        type: 'p',
        text: 'No app replaces good food, fair rent, or a honest caretaker. Software helps you stop flying blind: see which beds are empty, who has not paid, and how long a room has been vacant so you act this week — not at month end. RunMyPG keeps occupancy, tenants, bills and deposits in one place on web and Android, free to use — so your energy goes to filling beds, not reconciling Excel and WhatsApp at night.',
      },
    ],
  },
  {
    slug: 'pg-management-software-india',
    title: 'PG management software in India: what owners actually need',
    description:
      'A practical look at PG management software for Indian owners — occupancy, rent, tenants and deposits — without hotel-style bloat.',
    category: 'Guides',
    date: '2026-09-08',
    readMins: 7,
    blocks: [
      {
        type: 'p',
        text: 'Most paying guest owners in India still run the property from a mix of Excel, WhatsApp groups and a notebook at the gate. It works until you have more than a handful of beds — then empty rooms hide in plain sight, rent chases pile up, and deposits become arguments.',
      },
      {
        type: 'p',
        text: 'PG management software is not hotel PMS. You do not need channel managers or front-desk night audit. You need a clear bed map, monthly bills, tenant records and a phone app when you are on site.',
      },
      {
        type: 'h2',
        text: 'What “good enough” software must cover',
      },
      {
        type: 'ul',
        items: [
          'Bed occupancy by room — vacant, occupied, reserved — in one glance',
          'Rent and other bills for the current month, with paid vs pending',
          'Tenant onboarding: name, contact, rent, security deposit, assigned bed',
          'Deposit tracking so refunds are not guesswork',
          'More than one PG, if you already run two buildings',
          'Web console for desk work and Android for rounds at the property',
        ],
      },
      {
        type: 'h2',
        text: 'Who it is for',
      },
      {
        type: 'p',
        text: 'Owners and managers in Noida, Gurgaon, Bengaluru, Pune and similar cities — student PGs, working-professional hostels, and mixed buildings. If your day is “which bed is empty” and “who has not paid”, you are the user.',
      },
      {
        type: 'h2',
        text: 'How RunMyPG approaches this',
      },
      {
        type: 'p',
        text: 'RunMyPG is built only for this workflow. The web console is the owner dashboard. The Android app uses the same login for work at the property. It is free to use.',
      },
    ],
  },
  {
    slug: 'track-pg-occupancy',
    title: 'How to track PG occupancy without walking every floor',
    description:
      'Stop guessing empty beds. A simple occupancy map for PG and hostel owners — rooms, beds and status in one view.',
    category: 'Operations',
    date: '2026-09-06',
    readMins: 6,
    blocks: [
      {
        type: 'p',
        text: 'Empty beds leak rent. The usual method is a walkthrough, a caretaker call, or a spreadsheet that nobody updated after the last checkout. By the time you notice a vacancy, you have already lost a week.',
      },
      {
        type: 'h2',
        text: 'Keep one map, not three lists',
      },
      {
        type: 'p',
        text: 'List rooms. Under each room, list beds. Mark each bed occupied or empty. That is the whole model. Colour or labels beat long notes. If a tenant is assigned to bed 2-A, the map should show it without opening a second file.',
      },
      {
        type: 'ul',
        items: [
          'Update the map the same day someone moves in or out',
          'Do not keep a separate “WhatsApp occupancy” chat as the source of truth',
          'If you have two properties, switch buildings — do not mix beds in one sheet',
        ],
      },
      {
        type: 'h2',
        text: 'On-site vs at the desk',
      },
      {
        type: 'p',
        text: 'You check occupancy at the PG on your phone. You plan filling vacancies at home on a laptop. Both views must be the same data. RunMyPG shows rooms and beds on web and Android so you are not reconciling two versions at night.',
      },
      {
        type: 'h2',
        text: 'A weekly occupancy habit that actually sticks',
      },
      {
        type: 'ul',
        items: [
          'Every Sunday: count empty beds and beds empty more than 14 days',
          'Same day as checkout: mark the bed vacant — not “when I remember”',
          'If you run two PGs, switch property before you update — never one mixed sheet',
        ],
      },
      {
        type: 'p',
        text: 'Software does not fill a bed. It stops you discovering vacancy a week late. Pair the map with honest listings and fast turnaround — that is operations, not a dashboard screenshot.',
      },
    ],
  },
  {
    slug: 'pg-rent-collection',
    title: 'PG rent collection: stop chasing tenants only on WhatsApp',
    description:
      'How PG owners in India can track monthly rent and pending bills without a messy WhatsApp trail.',
    category: 'Rent & Bills',
    date: '2026-09-04',
    readMins: 6,
    blocks: [
      {
        type: 'p',
        text: 'WhatsApp is fine for a reminder. It is a weak ledger. Screenshots, “I’ll pay Monday”, and UPI forwards do not tell you, at month end, who is clear and who is not.',
      },
      {
        type: 'h2',
        text: 'One bill per tenant per month',
      },
      {
        type: 'p',
        text: 'Generate (or record) a bill for the month. Mark it paid when money actually lands. Pending stays pending until then. Optional extras — electricity, Wi-Fi — belong on the same bill or as a clear add-on, not a side chat.',
      },
      {
        type: 'ul',
        items: [
          'Start every month with a pending list, not a memory check',
          'Do not delete old months — you will need them for disputes',
          'Caretaker updates should hit the same system you use at the desk',
        ],
      },
      {
        type: 'h2',
        text: 'What RunMyPG tracks',
      },
      {
        type: 'p',
        text: 'The bills screen is the month’s collection picture: paid and pending, tied to the tenant and bed. Mark paid on the phone when you are at the PG; the web dashboard updates. No second spreadsheet.',
      },
    ],
  },
  {
    slug: 'pg-security-deposit',
    title: 'How to Track PG Security Deposits & Refunds Cleanly',
    description:
      'Record PG security deposits, deductions and checkout refunds per tenant so there are zero arguments at move-out.',
    category: 'Rent & Bills',
    date: '2026-09-02',
    readMins: 5,
    blocks: [
      {
        type: 'p',
        text: 'Security deposit fights are rarely about the law first. They are about missing numbers: how much was taken, what was deducted, what is left to refund. If that lives in a chat from 11 months ago, you will lose time — and sometimes a tenant review.',
      },
      {
        type: 'h2',
        text: 'Capture it at onboarding',
      },
      {
        type: 'ul',
        items: [
          'Deposit amount next to rent, on the tenant record',
          'Date received',
          'At checkout: deductions with a one-line reason, then refund amount',
        ],
      },
      {
        type: 'h2',
        text: 'Keep it with the bed, not in a side notebook',
      },
      {
        type: 'p',
        text: 'When the bed is vacated, the deposit story should still be on that tenant. RunMyPG stores deposit with the tenant so you are not hunting Excel tabs named “old PG_final_v3”.',
      },
    ],
  },
  {
    slug: 'excel-vs-pg-software',
    title: 'Excel vs PG Management Software: Which Saves More Rent?',
    description:
      'Spreadsheets work for 6 beds, not 60. See when Indian PG owners outgrow Excel & WhatsApp for bed occupancy and rent collection.',
    category: 'Guides',
    date: '2026-08-28',
    readMins: 6,
    blocks: [
      {
        type: 'p',
        text: 'Excel is honest: it does exactly what you type. That is also the problem. Nobody types a checkout at 11pm. The sheet and the building drift apart. WhatsApp fills the gap, and now you have two sources of truth.',
      },
      {
        type: 'h2',
        text: 'Signs you have outgrown the sheet',
      },
      {
        type: 'ul',
        items: [
          'You cannot answer “how many empty beds tonight” without a call',
          'Two people edit copies of the same file',
          'Rent pending is a feeling, not a list',
          'You added a second PG and the columns exploded',
        ],
      },
      {
        type: 'h2',
        text: 'What to move first',
      },
      {
        type: 'p',
        text: 'Move occupancy and rent first. Deposits and extra bills next. You do not need a 40-feature hostel suite. RunMyPG is intentionally small: beds, tenants, bills, deposits — web plus Android.',
      },
    ],
  },
  {
    slug: 'manage-multiple-pgs',
    title: 'Manage multiple PGs from one dashboard',
    description:
      'Property switcher, separate occupancy and billing per building — how multi-PG owners stay sane.',
    category: 'Operations',
    date: '2026-08-22',
    readMins: 5,
    blocks: [
      {
        type: 'p',
        text: 'The second PG is where informal systems break. Beds from Noida and Gurgaon in one sheet look fine until you mark the wrong room occupied.',
      },
      {
        type: 'h2',
        text: 'One account, separate properties',
      },
      {
        type: 'p',
        text: 'Each building should have its own rooms, beds, tenants and bills. You switch property in the console instead of opening another workbook. Reports stay per PG so collections are not mixed.',
      },
      {
        type: 'ul',
        items: [
          'Name properties clearly (area + building, not “PG 2”)',
          'Do not share a single occupancy map across cities',
          'Use the same login on phone so on-site staff see the active property',
        ],
      },
      {
        type: 'h2',
        text: 'RunMyPG switcher',
      },
      {
        type: 'p',
        text: 'Add as many properties as you run. The dashboard, beds and bills follow the property you selected. Free to use — built for owners who already outgrew one address.',
      },
    ],
  },
  {
    slug: 'how-to-manage-pg-hostel-india-guide',
    title: 'How to manage a PG hostel in India: step-by-step ground guide for owners',
    description:
      'A ground-level playbook for Indian PG owners: bed occupancy tracking, on-time rent collection, electricity sub-meter billing, and security deposit settlements without disputes.',
    category: 'Guides',
    date: '2026-11-18',
    readMins: 9,
    blocks: [
      {
        type: 'p',
        text: 'Running a paying guest (PG) accommodation in India looks simple on paper: fill rooms, collect rent on the 1st, pay electricity, pocket the margin. On the ground in hubs like Bengaluru, Kota, Pune, Gurgaon, or Delhi, daily management quickly turns into friction: unpaid rent dragging into the 15th, empty beds discovered too late, surprise electricity bills, and heated arguments over security deposit refunds.',
      },
      {
        type: 'h2',
        text: 'The 4 silent leaks in daily PG operations',
      },
      {
        type: 'ul',
        items: [
          'Ghost vacancy: A bed is vacated on the 3rd floor, but the owner or manager only discovers it days later when a walk-in asks for a sharing spot.',
          'The delayed rent cycle: Tenants pay in piecemeal installments across 3 weeks, leaving you short on building rent, cook salaries, and utility bills.',
          'Sub-meter chaos: Air conditioner and geyser sub-meter units are recorded haphazardly on slips of paper that get misplaced by the caretaker.',
          'Checkout disputes: At move-out, the tenant claims the full deposit while the owner scrambles to verify unpaid bills, notice period compliance, and physical room damage.',
        ],
      },
      {
        type: 'h2',
        text: 'Step 1: Build an unbending bed matrix (Not a tenant list)',
      },
      {
        type: 'p',
        text: 'Most owners maintain a list of tenant names in a notebook or WhatsApp chat. When someone vacates, they cross out the name. This creates blind spots. Always manage by physical inventory first: Building → Floor → Room Number → Bed (e.g. Bed A, B, C). A bed has only two valid states: Occupied (with a linked tenant and billing day) or Vacant. When you walk the floors, you audit beds against the system, not vague headcount.',
      },
      {
        type: 'h2',
        text: 'Step 2: Enforce the 1st-to-5th rent cycle with zero embarrassment',
      },
      {
        type: 'p',
        text: 'Chasing rent manually feels awkward. The secret to on-time rent recovery is predictable system notices. Set a fixed rent cycle for every tenant on move-in (e.g., due on the 1st, grace period until the 5th). Send an automated or templated WhatsApp reminder on the 1st morning stating the exact dues, electricity units, and UPI QR code. When the reminder comes as a software ledger statement rather than a personal plea, 85% of tenants pay within 48 hours.',
      },
      {
        type: 'h2',
        text: 'Step 3: Track electricity sub-meters on billing day, not checkout',
      },
      {
        type: 'p',
        text: 'Electricity is the single biggest source of friction in Indian PGs. Record starting sub-meter units on the move-in inspection sheet. On the monthly billing date, log current units, deduct the previous reading, and multiply by the per-unit commercial/domestic tariff. Add this as a line item to the monthly rent bill rather than letting it accumulate until move-out.',
      },
      {
        type: 'h2',
        text: 'Step 4: Standardize the 30-day notice and deposit deduction protocol',
      },
      {
        type: 'p',
        text: 'Never settle security deposits verbally at the gate. Require a written notice (via WhatsApp or email) 30 days prior. On checkout day, generate a simple move-out settlement: Initial Deposit minus (pending rent + pending electricity units + deep cleaning / repaint deductions per signed rules). Hand over the balance via UPI with a clear receipt link. This permanently protects your local reputation and Google review score.',
      },
      {
        type: 'h2',
        text: 'Why RunMyPG replaces the register and WhatsApp chaos',
      },
      {
        type: 'p',
        text: 'RunMyPG is built ground-up for Indian PG and hostel owners. It gives you a live visual bed map, tracks pending balances with one-tap payment marking, records security deposits, and syncs seamlessly between your desktop browser and Android mobile app. No bloated ERP features — just the core tools required to run a tight, profitable PG.',
      },
    ],
  },
];

export function getBlogPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function getLatestPosts(count = 3): BlogPost[] {
  return getBlogPosts().slice(0, count);
}

export function getRelatedPosts(slug: string, count = 3): BlogPost[] {
  const current = getBlogPost(slug);
  const others = getBlogPosts().filter((p) => p.slug !== slug);
  if (!current) return others.slice(0, count);
  const same = others.filter((p) => p.category === current.category);
  const rest = others.filter((p) => p.category !== current.category);
  return [...same, ...rest].slice(0, count);
}

/**
 * Search-snippet overrides. The on-page H1 and lead keep the full editorial wording;
 * <title> must be ≤50 chars (so " | RunMyPG" fits in 60) and descriptions 120–158 chars.
 */
const BLOG_SEO: Record<string, { title?: string; description?: string }> = {
  'pg-legal-compliance-checklist-india': {
    title: 'PG Legal Compliance Checklist India (2026)',
    description:
      'Trade licence, FSSAI if you serve food, police verification, GST, deposits and tenant records: a 2026 checklist for PG and hostel owners in India.',
  },
  'pg-tenant-onboarding-checklist': {
    title: 'PG Tenant Onboarding Checklist for India',
    description:
      'A PG tenant onboarding checklist for Indian owners: ID, agreement, deposit, room handover, police verification and the bed record on move-in day.',
  },
  'pg-house-rules-template': {
    title: 'PG House Rules Template Owners Can Adapt',
    description:
      'A short PG house rules template for Indian owners: timings, guests, rent, kitchen, noise, electricity and complaints, plus how to get rules signed.',
  },
  'pg-security-deposit-rules-india': {
    title: 'PG Security Deposit Rules in India',
    description:
      'PG security deposit rules for Indian owners: when a two-month cap applies, what you can deduct, refund timing, and the records that prevent disputes.',
  },
  'pg-electricity-submeter-billing-guide': {
    title: 'PG Electricity Sub-Meter Billing Guide',
    description:
      'How PG owners calculate sub-meter units, set a rate from the DISCOM bill, split a shared room, and add each tenant share to the monthly rent bill.',
  },
  'gst-on-pg-rent-india-20000-rule': { title: 'GST on PG Rent in India: ₹20,000 & 90-Day Rule' },
  'pg-food-complaints-mess-cost-per-tenant': { title: 'PG Food Complaints: Fix the Mess, Keep Tenants' },
  'pg-business-profit-per-bed-break-even': { title: 'PG Business Profit Per Bed: Break-Even Math' },
  'runmypg-features-guide-pg-owners': { title: 'RunMyPG Features: Complete Guide for PG Owners' },
  'set-up-pg-on-runmypg-first-evening': { title: 'Set Up Your PG on RunMyPG in One Evening' },
  'pg-part-payments-receipts-late-fees': { title: 'PG Part Payments, Rent Receipts & Late Fees' },
  'pg-enquiry-tracker-fill-beds-faster': { title: 'PG Enquiry Tracker: Fill Empty Beds Faster' },
  'pg-tenant-documents-transfer-move-out': { title: 'PG Tenant Documents, Transfers & Move-Outs' },
  'pg-caretaker-staff-salary-expenses-profit': { title: 'PG Caretaker Login, Salary & Real Profit' },
  'how-to-manage-pg-tenants-collect-rent-india-2026': {
    title: 'Manage PG Tenants & Collect Rent on Time (2026)',
    description:
      'A 2026 playbook for Indian PG owners: tenant check-in, bed occupancy, sub-meter electricity, UPI tracking and polite WhatsApp rent reminders.',
  },
  'pg-tenant-support-ticket-management': {
    title: 'PG Tenant Complaints & Maintenance Tickets',
    description:
      'How Indian PG and hostel owners track plumbing, Wi-Fi, electrical and housekeeping complaints per room without losing them in WhatsApp groups.',
  },
  'pg-security-deposit-move-out-management-2026': {
    title: 'PG Security Deposit & Move-Out Guide (2026)',
    description:
      'A 2026 guide for Indian PG owners on security deposit rules, notice period deductions, move-out inspection and clear settlement slips.',
  },
  'how-to-manage-pg-hostel-india-guide': {
    title: 'How to Manage a PG Hostel in India: Owner Guide',
    description:
      'A ground-level playbook for Indian PG owners: bed occupancy tracking, on-time rent collection, sub-meter electricity billing and fair deposit refunds.',
  },
  'pg-owner-android-app': { title: 'PG Owner App for Android: Beds & Rent On Site' },
  'empty-pg-beds-nightly-stays': {
    title: 'Empty PG Beds: Fill the Month Before Nightly Stays',
    description:
      'Nightly stays look like free money on an empty bed, but they add ID checks, linen and neighbour complaints. How Indian PG owners should decide.',
  },
  'pg-tenant-notices-whatsapp-email': {
    title: 'How to Send Notices to Every PG Tenant',
    description:
      'Water cut, Wi-Fi down, rent due: a practical way Indian PG owners announce to every occupant from a tenant list, then send on WhatsApp or email.',
  },
  'pg-rent-reminders-india': { title: 'PG Rent Reminders in India: Chase from a List' },
  'pg-move-out-notice-period-india': { title: 'PG Move-Out in India: Notice, Checkout, Deposit' },
  'pg-tenant-portal-do-you-need-one': {
    title: 'Does Your PG Need a Tenant Portal?',
    description:
      'Self-service sounds modern, but for many Indian PGs a tenant portal is one more login nobody opens. What owners actually need, and why.',
  },
  'pg-tenant-complaints-without-tickets': {
    title: 'PG Tenant Complaints: Close the Loop Simply',
    description:
      'Wi-Fi, water, a broken lock: how Indian PG owners log and close tenant complaints with a simple record tied to the room, not a muted group chat.',
  },
  'choose-pg-management-software-india-2026': {
    title: 'How to Choose PG Management Software (2026)',
    description:
      'What to look for in PG software in India: bed-level occupancy, monthly rent, deposits, phone plus desk, and what most “best software” lists skip.',
  },
  'excel-to-pg-software-without-bulk-import': {
    title: 'Move Your PG from Excel to Software Safely',
    description:
      'One wrong Excel column and two tenants share a bed. A safer order for Indian PG owners moving to software: property, rooms, beds, then a clean import.',
  },
  'pg-monthly-rent-without-spreadsheet-stress': { title: 'PG Tenants & Rent Through the Month, Minus Excel' },
  'pg-tenant-verification-india': {
    title: 'PG Tenant Verification in India: Owner Checklist',
    description:
      'Aadhaar, police verification and rent agreements: what Indian PG owners usually do, what is local practice, and how a tenant record helps.',
  },
  'how-to-fill-pg-vacant-rooms': { title: 'How to Fill Vacant PG Rooms Fast (7 Fixes)' },
  'pg-management-software-india': { title: 'PG Management Software India: What Owners Need' },
  'track-pg-occupancy': {
    title: 'Track PG Occupancy Without Walking Every Floor',
    description:
      'Stop guessing empty beds. Build a simple occupancy map for your PG or hostel with rooms, beds and status in one view, on web and Android.',
  },
  'pg-rent-collection': {
    title: 'PG Rent Collection Without WhatsApp Chaos',
    description:
      'How PG owners in India track monthly rent, paid vs pending bills and UPI or cash payments without using a messy WhatsApp trail as the ledger.',
  },
  'pg-security-deposit': {
    title: 'Track PG Security Deposits & Refunds Cleanly',
    description:
      'Record PG security deposits, deductions and checkout refunds on each tenant record so move-out ends with a clear number instead of an argument.',
  },
  'excel-vs-pg-software': { title: 'Excel vs PG Management Software: Which Wins?' },
  'manage-multiple-pgs': {
    description:
      'How multi-PG owners keep separate occupancy, tenants and billing for every building with one login and a property switcher on web and Android.',
  },
};

export function getPostSeoTitle(post: BlogPost): string {
  return BLOG_SEO[post.slug]?.title ?? post.title;
}

export function getPostSeoDescription(post: BlogPost): string {
  return BLOG_SEO[post.slug]?.description ?? post.description;
}

type PostLinks = { solution: { href: string; label: string }; tool: string };

/** Every post routes readers to one money page and one free tool (slug from free-tools.ts). */
const BLOG_LINKS: Record<string, PostLinks> = {
  'pg-legal-compliance-checklist-india': {
    solution: { href: '/tenant-management-software', label: 'Tenant records for PG owners' },
    tool: 'pg-admission-form-generator',
  },
  'pg-tenant-onboarding-checklist': {
    solution: { href: '/tenant-management-software', label: 'Tenant management software' },
    tool: 'pg-admission-form-generator',
  },
  'pg-house-rules-template': {
    solution: { href: '/tenant-management-software', label: 'Tenant management software' },
    tool: 'pg-whatsapp-message-generator',
  },
  'pg-security-deposit-rules-india': {
    solution: { href: '/tenant-management-software', label: 'Deposits on the tenant record' },
    tool: 'pg-deposit-settlement-calculator',
  },
  'pg-electricity-submeter-billing-guide': {
    solution: { href: '/pg-rent-collection-software', label: 'PG rent collection software' },
    tool: 'pg-electricity-bill-calculator',
  },
  'gst-on-pg-rent-india-20000-rule': {
    solution: { href: '/pg-rent-collection-software', label: 'Per-tenant bills and receipts' },
    tool: 'pg-rent-receipt-generator',
  },
  'pg-food-complaints-mess-cost-per-tenant': {
    solution: { href: '/pg-management-software', label: 'PG management software' },
    tool: 'pg-profit-calculator',
  },
  'pg-business-profit-per-bed-break-even': {
    solution: { href: '/room-and-bed-management', label: 'See filled and empty beds at a glance' },
    tool: 'pg-profit-calculator',
  },
  'runmypg-features-guide-pg-owners': {
    solution: { href: '/pg-management-software', label: 'PG management software' },
    tool: 'pg-profit-calculator',
  },
  'set-up-pg-on-runmypg-first-evening': {
    solution: { href: '/room-and-bed-management', label: 'Room and bed management' },
    tool: 'pg-admission-form-generator',
  },
  'pg-part-payments-receipts-late-fees': {
    solution: { href: '/pg-rent-collection-software', label: 'PG rent collection software' },
    tool: 'pg-rent-receipt-generator',
  },
  'pg-enquiry-tracker-fill-beds-faster': {
    solution: { href: '/room-and-bed-management', label: 'See vacant beds at a glance' },
    tool: 'pg-whatsapp-message-generator',
  },
  'pg-tenant-documents-transfer-move-out': {
    solution: { href: '/tenant-management-software', label: 'Tenant management software' },
    tool: 'pg-deposit-settlement-calculator',
  },
  'pg-caretaker-staff-salary-expenses-profit': {
    solution: { href: '/hostel-management-software', label: 'Hostel management software' },
    tool: 'pg-profit-calculator',
  },
  'how-to-manage-pg-tenants-collect-rent-india-2026': {
    solution: { href: '/pg-rent-collection-software', label: 'PG rent collection software' },
    tool: 'pg-whatsapp-message-generator',
  },
  'pg-tenant-support-ticket-management': {
    solution: { href: '/pg-management-software', label: 'PG management software' },
    tool: 'pg-whatsapp-message-generator',
  },
  'pg-security-deposit-move-out-management-2026': {
    solution: { href: '/tenant-management-software', label: 'Tenant and deposit records' },
    tool: 'pg-deposit-settlement-calculator',
  },
  'how-to-manage-pg-hostel-india-guide': {
    solution: { href: '/hostel-management-software', label: 'Hostel management software' },
    tool: 'pg-electricity-bill-calculator',
  },
  'pg-owner-android-app': {
    solution: { href: '/pg-management-software', label: 'PG management software' },
    tool: 'pg-rent-receipt-generator',
  },
  'empty-pg-beds-nightly-stays': {
    solution: { href: '/room-and-bed-management', label: 'Room and bed management' },
    tool: 'pg-profit-calculator',
  },
  'pg-tenant-notices-whatsapp-email': {
    solution: { href: '/tenant-management-software', label: 'Tenant management software' },
    tool: 'pg-whatsapp-message-generator',
  },
  'pg-rent-reminders-india': {
    solution: { href: '/pg-rent-collection-software', label: 'PG rent collection software' },
    tool: 'pg-whatsapp-message-generator',
  },
  'pg-move-out-notice-period-india': {
    solution: { href: '/tenant-management-software', label: 'Keep tenant, bed, rent and deposit together' },
    tool: 'pg-deposit-settlement-calculator',
  },
  'pg-tenant-portal-do-you-need-one': {
    solution: { href: '/tenant-management-software', label: 'Owner-side tenant management' },
    tool: 'pg-admission-form-generator',
  },
  'pg-tenant-complaints-without-tickets': {
    solution: { href: '/pg-management-software', label: 'PG management software' },
    tool: 'pg-whatsapp-message-generator',
  },
  'choose-pg-management-software-india-2026': {
    solution: { href: '/pg-management-software', label: 'PG management software in India' },
    tool: 'pg-profit-calculator',
  },
  'excel-to-pg-software-without-bulk-import': {
    solution: { href: '/tenant-management-software', label: 'See the tenant management workflow' },
    tool: 'pg-admission-form-generator',
  },
  'pg-monthly-rent-without-spreadsheet-stress': {
    solution: { href: '/pg-rent-collection-software', label: 'Paid vs pending rent tracking' },
    tool: 'pg-rent-receipt-generator',
  },
  'pg-tenant-verification-india': {
    solution: { href: '/tenant-management-software', label: 'Tenant management software for PG owners' },
    tool: 'pg-admission-form-generator',
  },
  'how-to-fill-pg-vacant-rooms': {
    solution: { href: '/room-and-bed-management', label: 'See vacant beds at a glance' },
    tool: 'pg-profit-calculator',
  },
  'pg-management-software-india': {
    solution: { href: '/pg-management-software', label: 'PG management software' },
    tool: 'pg-profit-calculator',
  },
  'track-pg-occupancy': {
    solution: { href: '/room-and-bed-management', label: 'Room and bed management for PGs and hostels' },
    tool: 'pg-profit-calculator',
  },
  'pg-rent-collection': {
    solution: { href: '/pg-rent-collection-software', label: 'PG rent collection software' },
    tool: 'pg-rent-receipt-generator',
  },
  'pg-security-deposit': {
    solution: { href: '/tenant-management-software', label: 'Deposits on the tenant record' },
    tool: 'pg-deposit-settlement-calculator',
  },
  'excel-vs-pg-software': {
    solution: { href: '/pg-management-software', label: 'PG management software' },
    tool: 'pg-electricity-bill-calculator',
  },
  'manage-multiple-pgs': {
    solution: { href: '/room-and-bed-management', label: 'Bed occupancy across multiple properties' },
    tool: 'pg-profit-calculator',
  },
};

const DEFAULT_LINKS: PostLinks = {
  solution: { href: '/pg-management-software', label: 'PG management software' },
  tool: 'pg-rent-receipt-generator',
};

export function getPostLinks(slug: string): PostLinks {
  return BLOG_LINKS[slug] ?? DEFAULT_LINKS;
}

const POST_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Fixed month names: toLocaleDateString gives "Sep" or "Sept" depending on the browser, which breaks hydration. */
export function prettyPostDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${POST_MONTHS[month - 1]} ${year}`;
}
