import type { FeaturePage } from './types';

/** Team, properties & reports. Describe shipped behaviour only. */
export const TEAM_FEATURES: FeaturePage[] = [
  {
    slug: 'multiple-properties',
    name: 'Multiple properties',
    group: 'team',
    title: 'Manage Multiple PGs from One Login',
    description:
      'Run two, five or ten PGs from one owner account. Each property keeps its own beds, tenants, bills, expenses and caretakers. Free on web and Android.',
    h1: 'All your PGs in one account, never mixed up',
    lead:
      'The second PG is where the register system breaks. RunMyPG gives every building its own beds, tenants and money, behind one login.',
    card: 'Every building separate, with one login and a quick switch.',
    question: 'Can I manage more than one PG in one app?',
    answer:
      'Yes, add each building as a property in the same RunMyPG account and switch between them. Rooms, tenants, bills, expenses, staff and caretakers stay separate for each one.',
    preview: {
      title: 'Your properties',
      rows: [
        { label: 'Shanti PG, Noida', value: '38/42 beds', tone: 'good' },
        { label: 'Green Stay, Noida', value: '21/30 beds', tone: 'warn' },
        { label: 'City Hostel, Pune', value: '56/60 beds', tone: 'good' },
      ],
      foot: 'One login · three buildings',
    },
    problem: {
      heading: 'Two buildings, one confused spreadsheet',
      body: 'One PG fits in your head. With two or more, you need the details to stay in their own place.',
      points: [
        'Both buildings have a room 101, and payments go against the wrong one',
        'A caretaker sees tenants of a building they do not work in',
        'Total income looks fine while one property is losing money',
        'Rent day is different in each, so you are always chasing someone',
      ],
    },
    capabilities: [
      { title: 'Separate records', body: 'Each property has its own bed map, tenant list, payments, expenses and staff.' },
      { title: 'Its own rules', body: 'Set the billing day, late fee and UPI ID separately for each building.' },
      { title: 'Caretaker per building', body: 'Access is given one property at a time, so each caretaker sees only their own.' },
      { title: 'Compare honestly', body: 'Look at occupancy and profit for each building to see which one needs attention.' },
    ],
    steps: [
      { title: 'Set up your first PG', body: 'Get one building fully right before you add the next.' },
      { title: 'Add another property', body: 'Enter its name, city, address and billing day.' },
      { title: 'Add rooms, beds and tenants', body: 'Import from CSV if the list is long.' },
      { title: 'Switch as you work', body: 'Choose the property, and every page follows it.' },
    ],
    example: {
      heading: 'Example: the PG that looked fine',
      body: 'You run two PGs and together they make ₹1,20,000 a month. Looked at separately, one makes ₹1,35,000 and the other loses ₹15,000, with nine empty beds. Now you know where to spend this weekend.',
    },
    compare: [
      { task: 'Same room numbers', manual: 'Payments get mixed', runmypg: 'Rooms belong to a property' },
      { task: 'Different rent days', manual: 'Two calendars', runmypg: 'Billing day for each PG' },
      { task: 'Caretaker access', manual: 'Everyone sees the same sheet', runmypg: 'Only their own building' },
      { task: 'Which PG earns', manual: 'One combined total', runmypg: 'Profit for each property' },
    ],
    limit: 'You view one property at a time. There is no combined report across all buildings yet, and a tenant cannot be transferred from one property to another.',
    faqs: [
      { q: 'Is there a limit on properties?', a: 'No plan limit. Add the PGs you run to your one free account.' },
      { q: 'Can the PGs be in different cities?', a: 'Yes. Any Indian city and state works, and each property has its own address.' },
      { q: 'Can I use a different UPI ID for each PG?', a: 'Yes. The UPI ID is saved for each property, so payment links go to the right account.' },
      { q: 'Can one caretaker look after two buildings?', a: 'Add the same email as caretaker in both properties to give access to each.' },
    ],
    related: ['caretaker-login', 'reports', 'expenses-profit', 'bed-occupancy-map'],
    solution: '/pg-management-software',
    blog: ['manage-multiple-pgs', 'how-to-manage-pg-hostel-india-guide'],
    tool: 'pg-profit-calculator',
  },
  {
    slug: 'caretaker-login',
    name: 'Caretaker logins',
    group: 'team',
    title: 'PG Caretaker Login Without Access to Rent',
    description:
      'Give your PG caretaker a separate login for beds, check-ins, enquiries and repairs. Rent, payments and expenses stay hidden from them. Free to use.',
    h1: 'A caretaker login that keeps your money private',
    lead:
      'Your caretaker needs to know which bed is empty. They do not need to know what you earn. Give them their own login with only the work on it.',
    card: 'Beds, check-ins, enquiries and repairs, without rent or expenses.',
    question: 'Can I give my PG caretaker app access without showing rent?',
    answer:
      'Yes, add the caretaker by email and they sign in with their own account to handle beds, check-ins, enquiries and repairs. Rent payments, expenses and reports stay with the owner.',
    preview: {
      title: 'Caretaker access',
      rows: [
        { label: 'Bed map and check-in', value: 'Yes', tone: 'good' },
        { label: 'Enquiries and repairs', value: 'Yes', tone: 'good' },
        { label: 'Rent and payments', value: 'Hidden', tone: 'warn' },
        { label: 'Expenses and profit', value: 'Hidden', tone: 'warn' },
      ],
      foot: 'Remove access at any time',
    },
    problem: {
      heading: 'Sharing your password is not the answer',
      body: 'Many owners do it because it is quick. Then the caretaker changes, and the password does not.',
      points: [
        'One login shows your full collection to everyone who has it',
        'A caretaker who left can still open the app',
        'You are the only one who can check someone in, so you are always on call',
        'Bed updates arrive as voice notes that you type in at night',
      ],
    },
    capabilities: [
      { title: 'The work they do', body: 'Check tenants in and out, see beds, log enquiries, collect documents, book guest stays and update maintenance tickets.' },
      { title: 'The money they do not see', body: 'Payments, expenses, salaries, reports and property settings are for the owner only.' },
      { title: 'Their own sign-in', body: 'They use their own email with Google or a password, on the website or the Android app. You never share yours.' },
      { title: 'Remove in one step', body: 'Take away access and they lose this property straight away. All their past work stays.' },
    ],
    steps: [
      { title: 'Open Caretakers', body: 'Select the property they work in.' },
      { title: 'Add their email', body: 'Add their phone number too if you want to send the steps on WhatsApp.' },
      { title: 'Send the login message', body: 'It explains where to sign in and which email to use.' },
      { title: 'Try one check-in together', body: 'Five minutes on their phone saves many calls later.' },
    ],
    example: {
      heading: 'Example: a check-in while you are at a wedding',
      body: 'A new tenant arrives at 7 PM and you are in another city. The caretaker opens the empty bed, adds the tenant and attaches a photo of the ID. You see the bed fill up on your phone, and you did not have to leave the function.',
    },
    compare: [
      { task: 'Giving access', manual: 'Share your own password', runmypg: 'Separate login by email' },
      { task: 'Seeing your income', manual: 'Open to anyone with the sheet', runmypg: 'Hidden from caretakers' },
      { task: 'When they leave', manual: 'Change passwords everywhere', runmypg: 'Remove their access' },
      { task: 'Check-in when you are away', manual: 'Wait for you', runmypg: 'Caretaker does it' },
    ],
    limit: 'There is one caretaker role with fixed permissions. You cannot switch single permissions on or off, and caretakers cannot record rent, even in cash.',
    faqs: [
      { q: 'How many caretakers can I add?', a: 'You can add more than one, and caretaker logins are included in the free plan.' },
      { q: 'What if my caretaker does not use email?', a: 'Any Gmail account on their phone works. They can tap Continue with Google, so there is no password to remember.' },
      { q: 'If the caretaker collects cash, who records it?', a: 'You do. Ask them to tell you the amount, then record it and send the receipt to the tenant.' },
      { q: 'Can a caretaker change rooms, billing day or late fees?', a: 'No. Those settings are only for the owner.' },
    ],
    related: ['multiple-properties', 'enquiry-tracker', 'maintenance-tickets', 'staff-salary'],
    solution: '/pg-management-software',
    blog: ['pg-caretaker-staff-salary-expenses-profit', 'how-to-manage-pg-hostel-india-guide'],
    tool: 'pg-admission-form-generator',
  },
  {
    slug: 'reports',
    name: 'Reports and CSV export',
    group: 'team',
    title: 'PG Reports: Collection, Dues & Occupancy',
    description:
      'See PG collection rate, outstanding rent and occupancy, compare the last six months and export CSV files for Excel or your CA. Free on the web.',
    h1: 'PG reports you can read in two minutes',
    lead:
      'You should not need a Sunday afternoon to know how the PG is doing. Billed, collected, outstanding and occupancy come from the bills and beds you already keep.',
    card: 'Collections, dues and occupancy, with CSV files for your CA.',
    question: 'What reports does a PG owner need every month?',
    answer:
      'Four numbers cover most decisions: rent billed, rent collected, rent still outstanding and the share of beds occupied. RunMyPG shows all four for each property and exports them as CSV for Excel or your accountant.',
    preview: {
      title: 'Business pulse',
      rows: [
        { label: 'Collected', value: '91%', tone: 'good' },
        { label: 'Outstanding', value: '₹22,500', tone: 'warn' },
        { label: 'Occupancy', value: '38 of 42 beds', tone: 'good' },
      ],
      foot: 'Last 6 months · CSV export',
    },
    problem: {
      heading: 'Month-end should not mean starting over',
      body: 'The numbers exist. They are in a register, two bank apps and somebody’s memory.',
      points: [
        'Your CA asks for a summary and you spend an evening building it',
        'You know who is late this month, but not the total still due from before',
        'Occupancy is “almost full”, month after month',
        'The sheet’s formulas broke in August and nobody noticed',
      ],
    },
    capabilities: [
      { title: 'Collection rate', body: 'See how much of the billed rent has come in, with part payments counted.' },
      { title: 'Six-month trend', body: 'Billed and collected side by side for each month, so a slow slide is easy to see.' },
      { title: 'Occupancy by bed', body: 'Occupied beds out of total beds, not rooms, which is how a PG earns.' },
      { title: 'Three CSV files', body: 'Monthly summary, tenant list and outstanding bills. Each opens in Excel or Google Sheets.' },
    ],
    steps: [
      { title: 'Open Reports on the web', body: 'Choose the property you want to check.' },
      { title: 'Read the four numbers', body: 'Billed, collected, occupancy and active tenants.' },
      { title: 'Look at the trend', body: 'Ask why, if one month stands out.' },
      { title: 'Export for your CA', body: 'Download the monthly summary and share the file.' },
    ],
    example: {
      heading: 'Example: 95% full but short of cash',
      body: 'Occupancy is 95%, so everything feels fine. The report shows a collection rate of 78%, down from 90% three months ago. You do not have an empty-bed problem. You have a follow-up problem, and that is solved with reminders, not with a lower rent.',
    },
    compare: [
      { task: 'Month-end summary', manual: 'Built by hand', runmypg: 'Ready from your bills' },
      { task: 'Total outstanding', manual: 'Add up several tabs', runmypg: 'One figure, with a CSV list' },
      { task: 'Occupancy', manual: 'An estimate', runmypg: 'Counted from beds' },
      { task: 'File for the CA', manual: 'Photos of the register', runmypg: 'CSV export' },
    ],
    limit: 'Reports are on the web console, one property at a time. They are not GST returns or audited accounts, and expenses are shown separately on the Expenses page.',
    faqs: [
      { q: 'Can I see reports on the Android app?', a: 'The full report page and CSV export are on the website. The app’s dashboard still shows this month’s collected and pending rent.' },
      { q: 'What is a good collection rate for a PG?', a: 'By the end of the month, most owners aim for close to 100%. If yours stays under 90%, look at the reminder routine and late-fee rule first.' },
      { q: 'Can I export to Excel?', a: 'Yes. The files are CSV, which Excel and Google Sheets open directly.' },
      { q: 'Do reports include expenses?', a: 'Expenses and profit have their own page with a six-month view. Reports covers rent and occupancy.' },
    ],
    related: ['expenses-profit', 'rent-bills', 'multiple-properties', 'bulk-import-export'],
    solution: '/pg-management-software',
    blog: ['excel-vs-pg-software', 'pg-business-profit-per-bed-break-even'],
    tool: 'pg-profit-calculator',
  },
];
