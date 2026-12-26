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
  'Part payments & receipts',
  'Electricity sub-meter',
  'WhatsApp reminders',
  'Expenses & profit',
  'Caretaker login',
  'Auto late fees',
  'Bed transfer',
  'Move-out notice',
  'Enquiry tracker',
  'Tenant documents',
  'Staff salary',
] as const;

/**
 * Home FAQ — rendered visibly on the home page AND emitted as FAQPage JSON-LD.
 * Each answer opens with a direct 1–2 sentence answer (AEO), then optional detail.
 */
export const MARKETING_FAQS: { q: string; a: string }[] = [
  {
    q: 'What is RunMyPG?',
    a: 'RunMyPG is PG and hostel management software for paying guest owners in India. You manage tenants, rooms, bed occupancy, rent collection and security deposits from one owner account on the web and the Android app.',
  },
  {
    q: 'What is PG management software?',
    a: 'PG management software is an owner tool for beds, tenants, monthly rent and deposits in a paying guest building. RunMyPG is PG and hostel management software for India, with a web console and Android app, free to use.',
  },
  {
    q: 'Is there a free PG management app for Android?',
    a: 'Yes. RunMyPG has a free Android app for PG and hostel owners. Use the same login as the website. The website is the full owner console; the app is for work at the property.',
  },
  {
    q: 'Is RunMyPG really free?',
    a: 'Yes. RunMyPG is free, with no credit card required. If paid plans start later, price, billing period and how to cancel will be published on the pricing page before any charge.',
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
    q: 'What if a tenant pays only part of the rent?',
    a: 'Record exactly what came in. RunMyPG keeps the bill open with the balance due, counts the part payment as collected, and closes the bill when the rest arrives. Each payment, full or part, gets its own numbered receipt.',
  },
  {
    q: 'Can I give tenants a rent receipt?',
    a: 'Yes. Every payment you record gets a numbered receipt with your PG name, the month, amount, mode and balance due. Send it to the tenant on WhatsApp in one tap, or print it and save it as a PDF from the web console.',
  },
  {
    q: 'Can I shift a tenant to another room or bed?',
    a: 'Yes. Open the tenant and tap Change room / bed, pick any empty bed in the same PG and optionally update the rent. Bills, deposit and payment history stay with the tenant, and the room history shows every move.',
  },
  {
    q: 'Can I track enquiries and visits from new tenants?',
    a: 'Yes. Log every call or walk-in with name, phone, budget and source, book a visit or a call-back date, and the dashboard shows who to call today. When someone joins, one tap opens check-in with their details already filled. Owners and caretakers can both use it on web and Android.',
  },
  {
    q: 'Can I keep tenant ID proof and agreements in RunMyPG?',
    a: 'Yes. Each tenant has a checklist for ID proof, photo, rent agreement and police verification. Attach a photo or PDF, or just tick an item as done. Files are stored privately and open only for you and your caretakers through a link that expires in 5 minutes.',
  },
  {
    q: 'Can I pay staff salary from RunMyPG?',
    a: 'You can record it. Add your cook, cleaner or guard with their monthly salary and pay day; RunMyPG shows whose salary is due, and one tap records the payment as a salary expense so your monthly profit stays right. The money itself is paid by you, as usual.',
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
    a: 'Your caretaker can. Add them by email and they get their own login to check tenants in and out, see empty beds, log enquiries, collect tenant documents and update maintenance requests, without seeing rent or expenses. There is no tenant app, so tenants do not need to install anything.',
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
    task: 'Tenant pays half the rent',
    excel: 'Overwrite the cell or keep a side note nobody reads',
    runmypg: 'Part payment recorded; balance stays due on the bill',
  },
  {
    task: 'Rent receipt',
    excel: 'Handwritten slip or a screenshot of the UPI app',
    runmypg: 'Numbered receipt per payment, shared on WhatsApp or PDF',
  },
  {
    task: 'Tenant moves to another room',
    excel: 'Cut and paste rows between tabs, history lost',
    runmypg: 'Change bed in two taps; bills and history stay',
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
    task: 'New tenant enquiries',
    excel: 'Numbers on paper slips, call-backs forgotten',
    runmypg: 'Enquiry list with visit & call-back reminders, one-tap check-in',
  },
  {
    task: 'Tenant ID proofs & agreement',
    excel: 'Photocopies in a file, photos lost in WhatsApp',
    runmypg: 'Per-tenant checklist with private photo/PDF upload',
  },
  {
    task: 'Staff salary',
    excel: 'Remember who was paid, write it in a diary',
    runmypg: 'Salary due list; paying adds a salary expense automatically',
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
  'Part payments with numbered rent receipts',
  'Room / bed transfer & move-out notice',
  'Enquiry tracker with visit & call-back reminders',
  'Tenant documents checklist (private uploads)',
  'Staff list with salary due & one-tap payment record',
  'Tenant onboarding & security deposits',
  'WhatsApp reminder messages',
  'Revenue & occupancy reports with CSV export',
  'Bulk tenant import',
  'Support ticket inbox',
  'Guest & short-stay bookings',
  'Expense tracking & monthly profit',
  'Caretaker login (beds, check-ins, enquiries & tickets)',
  'Automatic late fees with one-tap Waive',
  'Web owner console + Android app',
  'No credit card, no transaction fees',
];
