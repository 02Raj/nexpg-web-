import type { FeaturePage } from './types';

/** Running the PG. Describe shipped behaviour only. */
export const OPS_FEATURES: FeaturePage[] = [
  {
    slug: 'enquiry-tracker',
    name: 'Enquiry tracker',
    group: 'ops',
    title: 'PG Enquiry Tracker: Calls, Visits & Follow-Ups',
    description:
      'Log every PG call and walk-in with budget and source, book visits and call-backs, and turn an enquiry into a check-in. Free on web and Android.',
    h1: 'Never lose a PG enquiry in your call log again',
    lead:
      'Someone calls while you are driving, asks for a 2-sharing bed under ₹9,000, and you say “I will call you back”. The enquiry tracker makes sure that you do.',
    card: 'Log calls and walk-ins, book visits and see who to call today.',
    question: 'How do I keep track of PG enquiries?',
    answer:
      'Save each caller with their name, phone, budget, sharing preference and source, and give them a visit or call-back date. RunMyPG then shows who needs a call or visit today, with overdue ones first.',
    preview: {
      title: 'To do today',
      rows: [
        { label: 'Meera · 2-sharing', value: 'Visit today', tone: 'good' },
        { label: 'Arjun · ₹8,000', value: 'Call back today', tone: 'good' },
        { label: 'Faizal · Single', value: 'Overdue', tone: 'warn' },
      ],
      foot: '7 open enquiries',
    },
    problem: {
      heading: 'Where good leads disappear',
      body: 'In June and July the phone does not stop. By evening, ten callers look the same in your call log.',
      points: [
        'You do not remember which number wanted single and which wanted 3-sharing',
        'The caretaker showed someone a room and forgot to tell you',
        'Nobody called back the person who said “after the 15th”',
        'You pay for a listing without knowing whether it brings anyone',
      ],
    },
    capabilities: [
      { title: 'The details that matter', body: 'Name, phone, budget, sharing type and how they found you: call, walk-in, WhatsApp, online listing or referral.' },
      { title: 'A next step for each person', body: 'Set a visit or call-back date with quick picks such as tomorrow, in two days or in a week.' },
      { title: 'Today’s list on the dashboard', body: 'Overdue and due-today enquiries appear when you open the app, so you start with the people who are waiting.' },
      { title: 'One tap to check-in', body: 'When they say yes, open check-in with their details already filled and pick the bed.' },
    ],
    steps: [
      { title: 'Save the caller', body: 'Name and phone are enough to start. Add budget and sharing if you have them.' },
      { title: 'Book a visit or call-back', body: 'Pick a date before you put the phone down.' },
      { title: 'Confirm on WhatsApp', body: 'A short message with the visit date is ready for you to send.' },
      { title: 'Mark what happened', body: 'Visited, joined or lost. Do not leave old enquiries open.' },
      { title: 'Convert to a tenant', body: 'Their name and phone carry over to the check-in form.' },
    ],
    example: {
      heading: 'Example: “I will decide after my exam”',
      body: 'A student visits on 3 May but can only confirm after the 20th. You set a call-back for the 21st and forget about it. On the 21st, their name is at the top of your dashboard. You call before the PG across the road does.',
    },
    compare: [
      { task: 'Saving a lead', manual: 'Call log or a paper slip', runmypg: 'Name, budget and source saved' },
      { task: 'Follow-up date', manual: 'Kept in your head', runmypg: 'On today’s list' },
      { task: 'Caretaker’s walk-ins', manual: 'Told to you later, maybe', runmypg: 'Same list for both of you' },
      { task: 'When they join', manual: 'Write the details again', runmypg: 'Check-in form prefilled' },
    ],
    limit: 'RunMyPG does not bring enquiries or pull leads from listing sites. It helps you follow up on the people who contact you.',
    faqs: [
      { q: 'Can my caretaker add enquiries?', a: 'Yes. Owners and caretakers share the same enquiry list for a property.' },
      { q: 'Can I see how many enquiries turn into tenants?', a: 'Yes. The enquiries page shows how many are open and what share of closed enquiries joined.' },
      { q: 'Do I get a notification for call-backs?', a: 'Due enquiries show on the dashboard when you open RunMyPG. There is no push alert or SMS.' },
      { q: 'Can I tell which source works best?', a: 'The source is saved on every enquiry, so you can look through who joined and where they came from.' },
    ],
    related: ['bed-occupancy-map', 'move-out-notice', 'tenant-management', 'caretaker-login'],
    solution: '/pg-management-software',
    blog: ['pg-enquiry-tracker-fill-beds-faster', 'how-to-fill-pg-vacant-rooms'],
    tool: 'pg-whatsapp-message-generator',
  },
  {
    slug: 'maintenance-tickets',
    name: 'Support tickets',
    group: 'ops',
    title: 'PG Maintenance & Complaint Tickets',
    description:
      'Log PG complaints such as water leaks, Wi-Fi and broken locks with a priority, and track each one until it is closed. Free on web and Android.',
    h1: 'Maintenance tickets for complaints that need closing',
    lead:
      'A tenant rarely leaves because a geyser broke. They leave because they told you three times. Log it once and track it until it is fixed.',
    card: 'Log repairs and complaints, set priority and track to closure.',
    question: 'How do I manage tenant complaints in a PG?',
    answer:
      'Write each complaint down as a ticket with a title, category and priority, then move it from open to in progress, resolved and closed. In RunMyPG, you and your caretaker work from the same list.',
    preview: {
      title: 'Open tickets',
      rows: [
        { label: 'Water leak, room 204', value: 'High', tone: 'warn' },
        { label: 'Wi-Fi slow, 2nd floor', value: 'In progress' },
        { label: 'Lock jammed, room 110', value: 'Resolved', tone: 'good' },
      ],
      foot: 'Maintenance · Billing · Other',
    },
    problem: {
      heading: 'Why complaints get repeated',
      body: 'Tenants complain wherever they can reach you: in the group, on a call, at the gate, to the cook. Each place has its own memory.',
      points: [
        'The message is buried under forty “good morning” forwards',
        'You believe it was fixed, the caretaker believes you called the plumber',
        'A leaking pipe and a squeaky fan get the same attention',
        'You cannot say how long something has really been pending',
      ],
    },
    capabilities: [
      { title: 'Category and priority', body: 'Mark a ticket as maintenance, billing or other, and as low, medium or high priority.' },
      { title: 'Four clear stages', body: 'Open, in progress, resolved and closed. Filter by stage to see only what still needs work.' },
      { title: 'Shared with your caretaker', body: 'The person who fixes it updates it. You see the change without a phone call.' },
      { title: 'Room for details', body: 'Add the room number, what is wrong and who is coming to repair it.' },
    ],
    steps: [
      { title: 'Create the ticket', body: 'Put the room number in the title, for example “Water leak in room 204”.' },
      { title: 'Set the priority', body: 'Keep high for water, power, locks and safety.' },
      { title: 'Move it along', body: 'Mark it in progress when someone is on it.' },
      { title: 'Check, then close', body: 'Ask the tenant if it is really fixed before you close it.' },
    ],
    example: {
      heading: 'Example: a Sunday morning check',
      body: 'You filter by open tickets and see three. One is a high-priority leak from Friday. You ring the plumber, mark it in progress, and add the repair cost to expenses later. By evening the caretaker has marked it resolved.',
    },
    compare: [
      { task: 'Receiving a complaint', manual: 'Group chat, call or at the gate', runmypg: 'One ticket on one list' },
      { task: 'What is urgent', manual: 'Whoever shouts loudest', runmypg: 'Priority on each ticket' },
      { task: 'Current status', manual: 'Call the caretaker', runmypg: 'Stage shown on the ticket' },
      { task: 'Past problems', manual: 'Scroll up', runmypg: 'Closed tickets stay on record' },
    ],
    limit: 'Tenants cannot raise tickets themselves because there is no tenant login. You or your caretaker log what they report.',
    faqs: [
      { q: 'Can I attach a photo to a ticket?', a: 'Not at the moment. Describe the problem in the ticket and keep the photo in your chat with the tenant.' },
      { q: 'Can the caretaker create tickets?', a: 'Yes. Caretakers can raise tickets and update their status.' },
      { q: 'Are repair costs linked to expenses?', a: 'No. Add the cost yourself under Expenses in the Maintenance category.' },
      { q: 'How fast should a PG fix complaints?', a: 'Water, power and locks on the same day, and smaller things within two or three days, is a sensible promise. Keeping tenants informed matters as much as speed.' },
    ],
    related: ['caretaker-login', 'expenses-profit', 'broadcast-notices', 'staff-salary'],
    solution: '/hostel-management-software',
    blog: ['pg-tenant-support-ticket-management', 'pg-tenant-complaints-without-tickets'],
    tool: 'pg-whatsapp-message-generator',
  },
  {
    slug: 'broadcast-notices',
    name: 'Broadcast notices',
    group: 'ops',
    title: 'PG Notice Templates to Send on WhatsApp',
    description:
      'Ready PG notices for water cuts, power, Wi-Fi, gate timing and rent. Edit the text and send it from your own WhatsApp. Free on web and Android.',
    h1: 'Send a notice to the whole PG in a minute',
    lead:
      'The tanker is late, the power will be off till four, the gate closes at 10:30. Start from a ready notice, change the time and send it on WhatsApp.',
    card: 'Ready notices for water, power, Wi-Fi, gate timing and rent.',
    question: 'How do I send a notice to all PG tenants?',
    answer:
      'Pick a template in RunMyPG, edit the text and open it in WhatsApp, then choose your PG’s group or the contacts who should get it. On the web you can also copy the phone numbers of all active tenants in one click.',
    preview: {
      title: 'Notice · Water supply',
      rows: [
        { label: 'When', value: 'Today, 2 to 5 PM' },
        { label: 'Reason', value: 'Tank cleaning' },
        { label: 'Active tenants', value: '42' },
      ],
      foot: 'Opens in your WhatsApp',
    },
    problem: {
      heading: 'Why notices do not reach everyone',
      body: 'A paper on the notice board reaches those who read it. A group message reaches those who are in the group.',
      points: [
        'New tenants were never added to the group',
        'Old tenants are still in it and reply to everything',
        'The message is typed in a hurry and leaves out the timing',
        'Ten people call to ask what they were just told',
      ],
    },
    capabilities: [
      { title: 'Five ready templates', body: 'Water supply, power or generator, Wi-Fi work, gate timings and a rent reminder, each with your PG’s name filled in.' },
      { title: 'Edit before you send', body: 'Change the time, the reason or the tone. You can also write your own from scratch.' },
      { title: 'Numbers of current tenants', body: 'On the web, copy the phone numbers of everyone who lives there now. People who have left are not included.' },
      { title: 'Opens in WhatsApp', body: 'The text is ready in your WhatsApp and you choose who gets it.' },
    ],
    steps: [
      { title: 'Choose the property', body: 'Tenant numbers and the PG name follow the property you select.' },
      { title: 'Pick a template', body: 'Or write your own message.' },
      { title: 'Check date and time', body: 'Say what will happen, from when, until when, and what tenants should do.' },
      { title: 'Open in WhatsApp and send', body: 'Choose your PG’s group, broadcast list or contacts.' },
    ],
    example: {
      heading: 'Example: a good water notice',
      body: '“Notice for residents of Shanti PG: water supply will be off today from 2 PM to 5 PM for tank cleaning. Please store water before 2.” It says what, when, why and what to do, so nobody needs to call you.',
    },
    compare: [
      { task: 'Writing the notice', manual: 'Typed from scratch', runmypg: 'Edit a template' },
      { task: 'Who lives here now', manual: 'Check the group against the register', runmypg: 'Active tenant numbers, copied' },
      { task: 'Second PG', manual: 'Easy to send to the wrong group', runmypg: 'PG name is in the text' },
      { task: 'Regular notices', manual: 'Find the old one and forward it', runmypg: 'Template is always there' },
    ],
    limit: 'You choose the recipients inside WhatsApp and press send. RunMyPG does not deliver the notice for you or show who has read it.',
    faqs: [
      { q: 'Does it send to every tenant automatically?', a: 'No. It opens WhatsApp with the text ready, and you select the group or contacts.' },
      { q: 'Can I write notices in Hindi?', a: 'Yes. The templates are in English, but you can type any language in the message box.' },
      { q: 'Should I use a group or a broadcast list?', a: 'A broadcast list keeps numbers private and stops reply storms, but only reaches people who have saved your number. A group reaches everyone in it.' },
      { q: 'Can I use it for rent reminders?', a: 'There is a general rent template. For individual dues, use the reminder on each pending bill, because it has the right name and amount.' },
    ],
    related: ['whatsapp-rent-reminders', 'maintenance-tickets', 'late-fees', 'caretaker-login'],
    solution: '/hostel-management-software',
    blog: ['pg-tenant-notices-whatsapp-email', 'pg-rent-reminders-india'],
    tool: 'pg-whatsapp-message-generator',
  },
  {
    slug: 'staff-salary',
    name: 'Staff salary',
    group: 'ops',
    title: 'PG Staff Salary Tracker: Cook, Cleaner, Guard',
    description:
      'Keep your PG staff list with monthly salary and pay day, see whose salary is due and record it as an expense in one click. Free on web and Android.',
    h1: 'Staff salaries, paid on time and counted once',
    lead:
      'The cook is paid on the 1st, the guard on the 7th, and the cleaner took an advance. Keep the list in one place and let each salary go into your expenses.',
    card: 'See whose salary is due; paying it records the expense.',
    question: 'How do I track staff salary for my PG?',
    answer:
      'Add each person with their role, monthly salary and pay day, and RunMyPG shows who is due, upcoming or paid for the month. When you mark a salary as paid, it is saved as a salary expense too.',
    preview: {
      title: 'January salaries',
      rows: [
        { label: 'Ramesh · Cook', value: 'Paid ₹14,000', tone: 'good' },
        { label: 'Sunita · Cleaner', value: 'Due ₹8,000', tone: 'warn' },
        { label: 'Bahadur · Guard', value: 'Pay day 7' },
      ],
      foot: 'Saved as salary expenses',
    },
    problem: {
      heading: 'Small salaries, big confusion',
      body: 'Four or five people, different dates, mostly cash. It feels too small for a system until something is paid twice.',
      points: [
        'You and your brother both pay the cleaner in the same week',
        'Salary is paid in cash and never reaches the expense sheet',
        'Profit looks good until you remember ₹35,000 of wages',
        'Someone left in March and is still on your list',
      ],
    },
    capabilities: [
      { title: 'A simple staff list', body: 'Cook, cleaner, security guard, manager, caretaker or other, each with a monthly salary and pay day.' },
      { title: 'Paid, due or upcoming', body: 'The status changes on the pay day. You can also move back to earlier months.' },
      { title: 'Expense added for you', body: 'A recorded salary appears under Expenses as “Salary”, so your monthly profit includes it.' },
      { title: 'Undo and archive', body: 'Remove a payment recorded by mistake. Mark people who have left, so that they stop showing as due.' },
    ],
    steps: [
      { title: 'Add your staff', body: 'Name, role, monthly salary and a pay day from 1 to 28.' },
      { title: 'Check who is due', body: 'Open Staff & salary at the start of the month.' },
      { title: 'Pay them as usual', body: 'In cash or by UPI, outside RunMyPG.' },
      { title: 'Record the payment', body: 'The salary expense is created with it, so do not add it again under Expenses.' },
    ],
    example: {
      heading: 'Example: profit before and after wages',
      body: 'Rent collected is ₹2,40,000 and other expenses are ₹1,30,000, so you believe you made ₹1,10,000. Wages for the cook, cleaner and guard come to ₹36,000. With salaries recorded, the month shows the true figure of ₹74,000.',
    },
    compare: [
      { task: 'Who is due', manual: 'Remember, or wait to be asked', runmypg: 'Due list for the month' },
      { task: 'Paid or not', manual: 'Diary tick', runmypg: 'Paid status for each person' },
      { task: 'Adding to expenses', manual: 'A second entry', runmypg: 'Created with the payment' },
      { task: 'Staff who left', manual: 'Name struck out', runmypg: 'Marked as left the job' },
    ],
    limit: 'This is a salary record, not payroll. It does not transfer money, make payslips, or work out PF, ESI, leave or attendance.',
    faqs: [
      { q: 'Is the staff list the same as caretaker login?', a: 'No. The staff list is for people you pay. Caretaker login gives someone access to the app. One person can be on both.' },
      { q: 'Can my caretaker see salaries?', a: 'No. Salaries and expenses are visible only to the owner.' },
      { q: 'How do I record an advance?', a: 'There is no separate advance entry. You can add it as an expense, then adjust the amount when you record the salary.' },
      { q: 'Can I keep separate staff for each PG?', a: 'Yes. Each property has its own staff list and expenses.' },
    ],
    related: ['expenses-profit', 'caretaker-login', 'reports', 'multiple-properties'],
    solution: '/pg-management-software',
    blog: ['pg-caretaker-staff-salary-expenses-profit', 'pg-business-profit-per-bed-break-even'],
    tool: 'pg-profit-calculator',
  },
  {
    slug: 'expenses-profit',
    name: 'Expense tracking and monthly profit',
    group: 'ops',
    title: 'PG Expense Tracker with Real Monthly Profit',
    description:
      'Record PG electricity, water, groceries, repairs, salaries and building rent, and see monthly rent minus expenses. Free, and visible only to you.',
    h1: 'Know what your PG really earned this month',
    lead:
      'Rent collected is not profit. Power bills, ration, wages and lease rent go out first. Record each spend in a few seconds and see what is left.',
    card: 'Record every spend and see rent collected minus expenses.',
    question: 'How do I calculate monthly profit for a PG?',
    answer:
      'Add up the rent collected for the month and subtract everything you spent, including salaries, food, electricity, repairs and building rent. RunMyPG does this for each property and shows the last six months.',
    preview: {
      title: 'January · Profit',
      rows: [
        { label: 'Rent collected', value: '₹2,40,000', tone: 'good' },
        { label: 'Expenses', value: '₹1,66,000', tone: 'warn' },
        { label: 'Profit', value: '₹74,000', tone: 'good' },
      ],
      foot: 'Collected − expenses',
    },
    problem: {
      heading: 'A full PG can still lose money',
      body: 'Most owners know their rent total to the rupee. Fewer know their costs, because those go out in small amounts from many pockets.',
      points: [
        'The plumber is paid from today’s cash rent and nobody writes it down',
        'Groceries rise a little every month without anyone noticing',
        'One building quietly covers the losses of the other',
        'You decide next year’s rent on a feeling',
      ],
    },
    capabilities: [
      { title: 'Categories for a PG', body: 'Electricity, water, staff salary, maintenance, grocery and food, Wi-Fi, building rent and other.' },
      { title: 'Quick entry', body: 'Choose the type, enter the amount and save. Do it on the phone while you are still at the shop.' },
      { title: 'Six-month view', body: 'Compare rent collected, spending and profit month by month, and notice when something changes.' },
      { title: 'For your eyes only', body: 'Caretakers cannot open expenses or profit, even though they use the same app.' },
    ],
    steps: [
      { title: 'Enter fixed costs first', body: 'Building rent, Wi-Fi and the electricity bill.' },
      { title: 'Record daily spends', body: 'Vegetables, gas, a tap washer. Small ones add up.' },
      { title: 'Pay salaries from the staff page', body: 'They come into expenses automatically.' },
      { title: 'Read the month', body: 'Check profit when most rent is in, not on the 3rd.' },
    ],
    example: {
      heading: 'Example: finding a ₹9,000 leak',
      body: 'Your groceries were ₹52,000 in October and ₹61,000 in December with the same number of tenants. Seeing the months side by side, you ask the cook and learn that milk is being bought from a dearer shop. You would not have noticed it in a diary.',
    },
    compare: [
      { task: 'Small cash spends', manual: 'Forgotten by night', runmypg: 'Entered on the phone' },
      { task: 'Salaries', manual: 'Kept in another notebook', runmypg: 'Come from the staff page' },
      { task: 'Profit', manual: 'Rent minus a guess', runmypg: 'Rent collected minus expenses' },
      { task: 'Two PGs', manual: 'One mixed pot', runmypg: 'Separate for each building' },
    ],
    limit: 'Profit here is a working figure, not an accounting statement. Part payments count as collected as soon as you record them, but tax, loans, deposits and guest-stay income are not included.',
    faqs: [
      { q: 'Can I add an expense for an earlier date?', a: 'Yes. Choose the date you spent the money, and it counts in that month.' },
      { q: 'Can I use it for income tax?', a: 'Use it to prepare, not to file. Your CA will still need invoices and bank statements.' },
      { q: 'Why is this month’s profit so low?', a: 'Early in the month, costs are recorded before all rent has come in. Look again after most bills are paid.' },
      { q: 'Can I see each PG separately?', a: 'Yes. Switch property and you see only its rent, expenses and profit.' },
    ],
    related: ['staff-salary', 'reports', 'rent-bills', 'multiple-properties'],
    solution: '/pg-management-software',
    blog: ['pg-business-profit-per-bed-break-even', 'pg-caretaker-staff-salary-expenses-profit'],
    tool: 'pg-profit-calculator',
  },
];
