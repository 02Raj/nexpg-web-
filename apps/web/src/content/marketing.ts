export const CITIES = [
  'Noida',
  'Gurgaon',
  'Delhi',
  'Ghaziabad',
  'Bangalore',
  'Pune',
  'Hyderabad',
  'Mumbai',
  'Chennai',
  'Lucknow',
  'Ahmedabad',
  'Chandigarh',
];

export const MARKETING_CAPABILITIES = [
  'Bed occupancy map',
  'Tenants & deposits',
  'Monthly bills',
  'Electricity sub-meter',
  'WhatsApp reminders',
  'Expenses & profit',
  'Caretaker login',
  'Auto late fees',
] as const;

/**
 * Home FAQ — rendered visibly on the home page AND emitted as FAQPage JSON-LD.
 * Each answer opens with a direct 1–2 sentence answer (AEO), then optional detail.
 */
export const MARKETING_FAQS: { q: string; a: string }[] = [
  {
    q: 'What is RunMyPG?',
    a: 'RunMyPG is PG management software for paying guest and hostel owners in India. You manage tenants, rooms, bed occupancy, rent bills and security deposits from one owner account on the web and the Android app.',
  },
  {
    q: 'Is RunMyPG really free?',
    a: 'Yes. RunMyPG is free while in beta, with no credit card required. If paid plans start later, price, billing period and how to cancel will be published on the pricing page before any charge.',
  },
  {
    q: 'Do the web console and Android app stay in sync?',
    a: 'Yes. Both use the same login and the same data, so a bill marked paid on the phone shows as paid on the website. Reports with CSV export and bulk tenant import are on the web console; daily work like beds, tenants and bills works on both.',
  },
  {
    q: 'How do I get the Android app?',
    a: 'Open the Android app page at /download, sign in with the same email as the website and tap Request Android app. When access is ready a Download button appears on the same page.',
  },
  {
    q: 'Can I move my existing Excel sheet into RunMyPG?',
    a: 'Yes. Set up your property, rooms and beds first, then use the CSV template on the web console’s Tools page to bulk import tenants. You can export tenants and reports back to Excel-compatible CSV at any time.',
  },
  {
    q: 'Does RunMyPG replace Excel for occupancy and rent?',
    a: 'For most owners with more than a handful of beds, yes. Excel only stays correct if someone updates every tab each night, while RunMyPG ties each tenant to a bed and each bill to the tenant on web and Android.',
  },
  {
    q: 'Does RunMyPG collect rent or charge transaction fees?',
    a: 'No. Tenants pay you directly by UPI, cash or bank transfer, and you mark the bill paid in RunMyPG. There is no payment gateway and no cut of your rent.',
  },
  {
    q: 'Does RunMyPG send WhatsApp reminders automatically?',
    a: 'No. Each pending bill has a WhatsApp reminder button that opens a pre-filled message, and you review and send it yourself. Nothing goes to a tenant without you.',
  },
  {
    q: 'Can I manage multiple PGs?',
    a: 'Yes. Add as many properties as you need under one account and switch between them. Each PG keeps its own rooms, beds, tenants and bills.',
  },
  {
    q: 'Can my caretaker or tenants log in?',
    a: 'Your caretaker can. Add them by email and they get their own login to check tenants in and out, see empty beds and update maintenance requests, without seeing rent or expenses. There is no tenant app, so tenants do not need to install anything.',
  },
  {
    q: 'Can I track PG expenses and monthly profit?',
    a: 'Yes, for owners only. Record expenses like electricity, water, staff salary, groceries, Wi-Fi and building rent on web or Android, and see this month’s profit after expenses on your dashboard.',
  },
  {
    q: 'Does RunMyPG support automatic late fees?',
    a: 'Yes. Set a one-time or per-day late fee with grace days and an optional cap in Settings, and RunMyPG adds it to overdue bills when you open the dashboard or Payments — with a one-tap Waive button if you want to forgive it.',
  },
  {
    q: 'Which cities do you support?',
    a: 'RunMyPG works in any Indian city and state. You type your city when you add a property; the city guides on this site are for local search only.',
  },
  {
    q: 'How do I contact RunMyPG?',
    a: 'Use the Contact page or email support@runmypg.in for product help and sales@runmypg.in for sales. We reply by email.',
  },
];

/** Excel/WhatsApp vs RunMyPG — every RunMyPG cell must be a shipped feature. */
export const EXCEL_COMPARISON: { task: string; excel: string; runmypg: string }[] = [
  {
    task: 'Which beds are empty?',
    excel: 'Walk the floors or ask the caretaker, then update the sheet',
    runmypg: 'Bed map shows occupied and vacant beds per room',
  },
  {
    task: 'Who has not paid this month?',
    excel: 'Scroll WhatsApp and UPI history, then colour cells',
    runmypg: 'Paid vs pending list, marked as money arrives',
  },
  {
    task: 'Electricity sub-meter bill',
    excel: 'Separate calculation, then add it to rent by hand',
    runmypg: 'Enter readings on the bill; units × rate is added',
  },
  {
    task: 'Rent reminder',
    excel: 'Type each message from scratch',
    runmypg: 'Pre-filled WhatsApp message from the pending bill',
  },
  {
    task: 'Deposit at move-out',
    excel: 'Search old rows and chats for the amount',
    runmypg: 'Deposit stays on the tenant record until refunded',
  },
  {
    task: 'On site vs at the desk',
    excel: 'One file on one laptop, or copies that drift',
    runmypg: 'Same account and data on web and Android',
  },
  {
    task: 'Monthly expenses & profit',
    excel: 'Separate diary for groceries, staff and power bills',
    runmypg: 'Owner-only expense log with monthly profit on dashboard',
  },
  {
    task: 'Late fees on overdue rent',
    excel: 'Calculate penalty by hand or forget to add it',
    runmypg: 'Auto one-time or per-day late fee with grace days & Waive',
  },
];

export const WORKFLOW_STEPS: { title: string; body: string; where: string }[] = [
  {
    title: 'Sign up in one tap',
    body: 'Continue with Google, or use your email and a password. No credit card, no sales call.',
    where: '~30 seconds',
  },
  {
    title: 'Confirm your email',
    body: 'Signed up with email? Tap the link we send — it signs you straight in. Google sign-up skips this step.',
    where: 'One click',
  },
  {
    title: 'Add your PG, rooms and beds',
    body: 'A short guided setup asks for your PG’s city, then rooms with single, double or triple sharing. Already on Excel? Import tenants by CSV.',
    where: '~2 minutes · web or Android',
  },
  {
    title: 'Run the month from one list',
    body: 'Check tenants in, generate bills, add electricity, send WhatsApp reminders and mark rent paid — at the desk or at the gate.',
    where: 'Web + Android, same data',
  },
];

export const PRICING_ITEMS = [
  'Unlimited beds & rooms',
  'Multi-property support',
  'Rent bills, electricity & payment tracking',
  'Tenant onboarding & security deposits',
  'WhatsApp reminder messages',
  'Revenue & occupancy reports with CSV export',
  'Bulk tenant import',
  'Support ticket inbox',
  'Guest & short-stay bookings',
  'Expense tracking & monthly profit',
  'Caretaker login (beds, check-ins & tickets)',
  'Automatic late fees with one-tap Waive',
  'Web owner console + Android app',
  'No credit card, no transaction fees',
];
