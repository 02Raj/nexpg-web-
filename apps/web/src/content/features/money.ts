import type { FeaturePage } from './types';

/** Rent & money. Describe shipped behaviour only. */
export const MONEY_FEATURES: FeaturePage[] = [
  {
    slug: 'rent-bills',
    name: 'Monthly rent bills',
    group: 'money',
    title: 'PG Rent Bills: Monthly Billing for All Tenants',
    description:
      'Create monthly rent bills for every PG tenant in one tap, with mid-month joining worked out for you. See who has paid and who is pending. Free.',
    h1: 'Monthly rent bills for the whole PG in one tap',
    lead:
      'On rent day you need one list: who owes what, and who has paid. RunMyPG raises a bill for every active tenant and keeps that list current through the month.',
    card: 'One bill per tenant each month, split into paid and pending.',
    question: 'How does monthly rent billing work in RunMyPG?',
    answer:
      'You set one billing day for each property, and RunMyPG creates a bill for every active tenant from their agreed rent. Each bill stays pending until you record the full payment.',
    preview: {
      title: 'January · Payments',
      rows: [
        { label: 'Paid on this month’s bills', value: '₹1,84,500', tone: 'good' },
        { label: 'Pending this month', value: '₹42,000', tone: 'warn' },
        { label: 'Earlier unpaid', value: '₹6,500', tone: 'warn' },
      ],
      foot: '24 paid · 6 pending',
    },
    problem: {
      heading: 'Why rent day drags on for two weeks',
      body: 'The money is usually there. What is missing is a list everyone can trust.',
      points: [
        'You check UPI alerts against a register, name by name',
        'Someone who joined on the 18th argues about the first month’s amount',
        'Last month’s unpaid balance is forgotten once the new month starts',
        'You message a tenant who paid in cash yesterday',
      ],
    },
    capabilities: [
      { title: 'Everyone billed together', body: 'Generate bills once and every active tenant gets one. Tapping again does not create duplicates.' },
      { title: 'First month pro-rated', body: 'If a tenant joins mid-month, the first bill covers only the days from their joining date.' },
      { title: 'Earlier dues stay visible', body: 'Unpaid bills from previous months have their own section and total, above the current month.' },
      { title: 'Extra charges on the bill', body: 'Add electricity from meter readings, or a custom charge such as cleaning, to one tenant’s bill.' },
    ],
    steps: [
      { title: 'Set your billing day', body: 'Any day from 1 to 28, chosen separately for each property.' },
      { title: 'Create the month’s bills', body: 'Open the dashboard on or after your billing day, or tap Generate bills in Payments.' },
      { title: 'Add electricity and extras', body: 'Do this before you send reminders, so the tenant sees one final amount.' },
      { title: 'Record money as it comes', body: 'UPI, cash or bank, in full or in part.' },
      { title: 'Work down the pending list', body: 'Whatever remains is your follow-up list for the week.' },
    ],
    example: {
      heading: 'Example: joined on the 21st',
      body: 'Imran joins on 21 November at ₹7,500 a month. November has 30 days and Imran’s stay covers 10 of them, so the first bill is ₹2,500 and carries a “Pro-rated” tag. If Imran asks why, you can explain it in one line.',
    },
    compare: [
      { task: 'Raising bills', manual: 'Copy last month’s sheet and edit', runmypg: 'Generate once for everyone' },
      { task: 'Mid-month joining', manual: 'Work it out by hand', runmypg: 'Pro-rated by days' },
      { task: 'Old dues', manual: 'Buried in an earlier tab', runmypg: 'Own section with a total' },
      { task: 'Who has paid', manual: 'Match UPI alerts with names', runmypg: 'Paid and pending lists' },
    ],
    limit: 'RunMyPG does not take the money or read your bank account. Tenants pay you directly, and you record the payment.',
    faqs: [
      { q: 'Can different tenants have different rents?', a: 'Yes. Each tenant’s bill uses the monthly rent saved on their own profile.' },
      { q: 'What if I raise someone’s rent?', a: 'You can set a new rent when you move a tenant to another bed. It applies from the next bill, and bills already raised do not change.' },
      { q: 'Can I have different billing days for two PGs?', a: 'Yes. The billing day is set for each property.' },
      { q: 'Does the bill include GST?', a: 'RunMyPG does not calculate GST. Whether it applies depends on your rent and stay length, so ask your CA.' },
    ],
    related: ['part-payments-receipts', 'electricity-billing', 'whatsapp-rent-reminders', 'late-fees'],
    solution: '/pg-rent-collection-software',
    blog: ['pg-rent-collection', 'pg-monthly-rent-without-spreadsheet-stress'],
    tool: 'pg-rent-receipt-generator',
  },
  {
    slug: 'part-payments-receipts',
    name: 'Part payments and rent receipts',
    group: 'money',
    title: 'PG Part Payments & Rent Receipts (UPI or Cash)',
    description:
      'Record half payments in UPI, cash or bank, keep the balance due on the bill and send a numbered rent receipt on WhatsApp. Free for PG owners.',
    h1: 'Part payments and numbered rent receipts',
    lead:
      '“₹4,000 now, the rest on Friday.” Take the money, record it in a few seconds, and let the bill remember the balance so that you do not have to.',
    card: 'Record any amount; the balance stays due and a receipt is ready.',
    question: 'How do I record a part payment of PG rent?',
    answer:
      'Open the pending bill, tap Record payment and enter the amount you received with the mode: UPI, cash or bank. The bill stays open for the remaining balance, and each payment gets its own numbered receipt.',
    preview: {
      title: 'Bill ₹8,500 · January',
      rows: [
        { label: 'Receipt 0041 · UPI', value: '₹4,000', tone: 'good' },
        { label: 'Receipt 0056 · Cash', value: '₹2,500', tone: 'good' },
        { label: 'Balance due', value: '₹2,000', tone: 'warn' },
      ],
      foot: 'Bill closes when the balance is paid',
    },
    problem: {
      heading: 'Half payments cause full arguments',
      body: 'Salaries come late and parents send money in pieces, so part payments are normal in a PG. Registers with one “Paid” column cannot handle them.',
      points: [
        'The cell says “paid” because some money came, and the rest is forgotten',
        'Cash given to the caretaker has no proof on either side',
        'A tenant needs receipts for their company’s HRA claim and you write twelve by hand',
        'You both remember different amounts',
      ],
    },
    capabilities: [
      { title: 'Any amount, any mode', body: 'Record UPI, cash or bank transfer for the exact sum received. One bill can have several payments.' },
      { title: 'The balance does the remembering', body: 'The bill shows what is already paid and what is left, and reminders ask only for the remainder.' },
      { title: 'A receipt for every payment', body: 'Each receipt has a number, your PG’s name, the month, amount, mode and balance due.' },
      { title: 'Share or print', body: 'Send the receipt on WhatsApp. On the web console you can also print it or save it as a PDF.' },
    ],
    steps: [
      { title: 'Open the pending bill', body: 'Search by name or phone in Payments.' },
      { title: 'Record what came in', body: 'Type the amount and choose the mode.' },
      { title: 'Send the receipt', body: 'Share it on WhatsApp while the tenant is still standing there.' },
      { title: 'Collect the rest later', body: 'The bill closes itself when the balance reaches zero.' },
    ],
    example: {
      heading: 'Example: “I already paid you in cash”',
      body: 'A tenant says the full ₹8,500 was paid. You open the bill together. It shows receipt 0041 for ₹4,000 by UPI and receipt 0056 for ₹2,500 in cash, both sent on WhatsApp on the day. The balance is ₹2,000 and the conversation is over in a minute.',
    },
    compare: [
      { task: 'Half the rent received', manual: 'A note in the margin', runmypg: 'Payment recorded, balance stays due' },
      { task: 'Cash proof', manual: 'None, or a paper slip', runmypg: 'Numbered receipt on WhatsApp' },
      { task: 'Receipts for HRA', manual: 'Write a year’s worth by hand', runmypg: 'Already there for each payment' },
      { task: 'Reminder amount', manual: 'Recalculate every time', runmypg: 'Uses the current balance' },
    ],
    limit: 'A receipt confirms what you recorded. RunMyPG does not check with the bank whether a UPI payment arrived, so look at your bank app first.',
    faqs: [
      { q: 'Can tenants use these receipts for HRA?', a: 'Many employers accept rent receipts with the PG’s name, month and amount, but some also ask for the owner’s PAN or a signature. The tenant should check with their employer.' },
      { q: 'Can I give a receipt without WhatsApp?', a: 'Yes. On the web console, open the receipt and print it or save it as a PDF.' },
      { q: 'Does a part payment stop the late fee?', a: 'The bill is still unpaid until the balance is cleared, so your late-fee rule can apply. You can waive the fee on that bill.' },
      { q: 'Can caretakers record rent?', a: 'No. Payments are visible only to the owner.' },
    ],
    related: ['rent-bills', 'late-fees', 'whatsapp-rent-reminders', 'security-deposits'],
    solution: '/pg-rent-collection-software',
    blog: ['pg-part-payments-receipts-late-fees', 'pg-rent-collection'],
    tool: 'pg-rent-receipt-generator',
  },
  {
    slug: 'electricity-billing',
    name: 'Electricity sub-meter charges',
    group: 'money',
    title: 'PG Electricity Billing by Sub-Meter Reading',
    description:
      'Turn PG sub-meter readings into a charge on the tenant’s rent bill. Enter previous and current units with your rate. Free on web and Android.',
    h1: 'Sub-meter electricity, added to the rent bill',
    lead:
      'AC season is when electricity turns into an argument. Enter two readings and your rate, and the tenant’s bill shows the units, the rate and the total.',
    card: 'Units × your rate, added to the tenant’s rent bill.',
    question: 'How do I calculate PG electricity from a sub-meter?',
    answer:
      'Subtract the previous reading from the current one to get the units used, then multiply by your rate per unit. RunMyPG does this on the tenant’s bill and writes the units and rate beside the amount.',
    preview: {
      title: 'Add to bill · Electricity',
      rows: [
        { label: 'Previous reading', value: '1,120' },
        { label: 'Current reading', value: '1,165' },
        { label: '45 units × ₹10', value: '₹450', tone: 'good' },
      ],
      foot: 'Added to the January bill',
    },
    problem: {
      heading: 'Why tenants question the electricity amount',
      body: 'They rarely object to paying. They object to a number that arrives with no explanation.',
      points: [
        'The amount is worked out on a calculator and nobody sees how',
        'It is collected separately, so some people pay rent and skip electricity',
        'Readings are on a scrap of paper that is gone by next month',
        'The rate changes in summer and half the tenants never hear of it',
      ],
    },
    capabilities: [
      { title: 'Readings become an amount', body: 'Type the previous reading, the current reading and the rate per unit. The total appears before you save.' },
      { title: 'The working is on the bill', body: 'The charge is saved as, for example, “Electricity (45 units @ ₹10/unit)”, so it explains itself.' },
      { title: 'One total to collect', body: 'The charge joins the rent bill. Reminders and receipts then use one combined amount.' },
      { title: 'A basic error check', body: 'If the current reading is not higher than the previous one, the charge is not added.' },
    ],
    steps: [
      { title: 'Read the meters', body: 'Do it on the same date each month. Taking a photo of each meter is a good habit.' },
      { title: 'Open the tenant’s pending bill', body: 'Tap Add charge and choose Sub-meter (Electricity).' },
      { title: 'Enter readings and rate', body: 'Check the calculated units and amount.' },
      { title: 'Add it to the bill', body: 'Then send one reminder for rent and electricity together.' },
    ],
    example: {
      heading: 'Example: one meter, two people in the room',
      body: 'Room 104 has one sub-meter and two tenants. It used 90 units at ₹10, which is ₹900. Split it first: add ₹450 to each bill as a custom charge named “Electricity, 45 of 90 units”. Both tenants see the same maths.',
    },
    compare: [
      { task: 'Working out units', manual: 'Calculator and a scrap of paper', runmypg: 'Two readings, done' },
      { task: 'Explaining the amount', manual: 'Repeat it to each tenant', runmypg: 'Units and rate on the bill' },
      { task: 'Collecting it', manual: 'Separate from rent', runmypg: 'Same bill, same payment' },
      { task: 'Typing mistake', manual: 'Found when a tenant complains', runmypg: 'Lower reading is refused' },
    ],
    limit: 'You read the meter and type the numbers. RunMyPG does not connect to smart meters, split a shared meter for you or carry last month’s reading forward.',
    faqs: [
      { q: 'How do I split one meter between roommates?', a: 'Divide the units yourself and add a custom charge to each tenant’s bill. The free electricity bill calculator on this site helps with the split.' },
      { q: 'What rate per unit should I charge?', a: 'Rules differ between states, and some limit what a landlord can recover. A rate close to what your electricity company charges is the easiest to defend.' },
      { q: 'Can I add a fixed electricity charge?', a: 'Yes. Choose Custom charge, name it and enter the amount.' },
      { q: 'Can I add the charge after rent is paid?', a: 'Add electricity while the bill is still pending. Paid bills do not show the Add charge option.' },
    ],
    related: ['rent-bills', 'part-payments-receipts', 'whatsapp-rent-reminders', 'expenses-profit'],
    solution: '/pg-rent-collection-software',
    blog: ['pg-electricity-submeter-billing-guide', 'pg-rent-collection'],
    tool: 'pg-electricity-bill-calculator',
  },
  {
    slug: 'late-fees',
    name: 'Automatic late fees',
    group: 'money',
    title: 'Automatic PG Late Fees with Grace Days',
    description:
      'Set a one-time or per-day late fee with grace days and a maximum. RunMyPG adds it to unpaid PG rent bills, and you can waive it in one tap.',
    h1: 'Late fees that follow one rule for everyone',
    lead:
      'Asking for a late fee is awkward when you decide it person by person. Set the rule once, tell your tenants, and let the bill apply it.',
    card: 'One-time or per-day fee after grace days, with a waive button.',
    question: 'How do automatic late fees work for PG rent?',
    answer:
      'You choose a one-time or per-day fee, the number of grace days and, for a per-day fee, an optional maximum. Once the grace period is over, RunMyPG adds the fee to unpaid bills when you open the dashboard or Payments.',
    preview: {
      title: 'Late fee rule',
      rows: [
        { label: 'Fee', value: '₹50 per day' },
        { label: 'Grace', value: '5 days' },
        { label: 'Maximum', value: '₹500' },
      ],
      foot: 'Rent due 5 Jan · fee starts on 11 Jan',
    },
    problem: {
      heading: 'A late fee nobody applies is not a rule',
      body: 'Many PGs print “₹100 per day after the 5th” on the notice board. Very few collect it.',
      points: [
        'You forget to add it, so tenants learn that it is not serious',
        'You charge one person and let another go, and they compare notes',
        'Nobody agrees on how many days late it was',
        'A per-day fee with no limit grows to a figure no one will pay',
      ],
    },
    capabilities: [
      { title: 'One-time or per day', body: 'Charge a flat amount once, or an amount for each day after the grace period.' },
      { title: 'Grace days you choose', body: 'Anything from 0 to 28 days. Five is a common choice, since salaries often arrive in the first week.' },
      { title: 'A maximum', body: 'Cap a per-day fee so that it stays reasonable.' },
      { title: 'Waive on one bill', body: 'Remove the fee for someone with a real problem. That bill is marked as waived and the rule stays on for the others.' },
    ],
    steps: [
      { title: 'Open Settings', body: 'Find the late fee section for the property.' },
      { title: 'Choose the rule', body: 'Set the type, amount, grace days and maximum. An example with dates shows how it will work.' },
      { title: 'Tell your tenants', body: 'Send the rule as a notice before the month begins.' },
      { title: 'Review overdue bills', body: 'The fee shows as its own line, with a Waive button beside it.' },
    ],
    example: {
      heading: 'Example: ₹50 a day with a ₹500 limit',
      body: 'Rent is due on the 5th with 5 grace days. Someone who pays on the 10th pays no fee. Someone who pays on the 14th is 4 days past the grace period and pays ₹200. Someone who disappears until the 30th pays ₹500 and not ₹1,000, because of the maximum.',
    },
    compare: [
      { task: 'Counting late days', manual: 'Check the calendar each time', runmypg: 'Counted from due date plus grace' },
      { task: 'Adding the fee', manual: 'Often forgotten', runmypg: 'Added to the unpaid bill' },
      { task: 'Same rule for all', manual: 'Depends on your mood', runmypg: 'One rule per property' },
      { task: 'Making an exception', manual: 'Nothing on record', runmypg: 'Bill marked “Late fee waived”' },
    ],
    limit: 'RunMyPG applies the rule you set. It does not check whether your agreement allows a late fee, so mention it in writing at check-in.',
    faqs: [
      { q: 'What is a fair late fee for a PG?', a: 'There is no single number. Many owners keep it small, such as ₹50 to ₹100 a day with a limit, because the aim is on-time rent and not extra income.' },
      { q: 'Will it charge tenants for old bills when I turn it on?', a: 'No. If a bill’s grace period had already ended before you switched the rule on, it is not charged.' },
      { q: 'Can two PGs have different rules?', a: 'Yes. Late fees are set separately for each property.' },
      { q: 'Can I turn it off?', a: 'Yes, at any time from Settings. It is off until you switch it on.' },
    ],
    related: ['rent-bills', 'whatsapp-rent-reminders', 'part-payments-receipts', 'broadcast-notices'],
    solution: '/pg-rent-collection-software',
    blog: ['pg-part-payments-receipts-late-fees', 'pg-rent-reminders-india'],
    tool: 'pg-whatsapp-message-generator',
  },
  {
    slug: 'security-deposits',
    name: 'Security deposits',
    group: 'money',
    title: 'PG Security Deposit Tracking & Settlement',
    description:
      'Keep PG security deposits apart from rent, list deductions at move-out and share a clear settlement on WhatsApp. Free for owners on web and Android.',
    h1: 'Security deposits, from check-in to settlement',
    lead:
      'A deposit is the tenant’s money that you are holding. Keep it separate from rent, write down every deduction, and the last day stays friendly.',
    card: 'Held apart from rent, settled with listed deductions at move-out.',
    question: 'How do I settle a PG security deposit at move-out?',
    answer:
      'Check the tenant out, list each deduction with a reason and amount, and record how you refunded the rest. RunMyPG works out the refund and prepares a settlement message for WhatsApp.',
    preview: {
      title: 'Deposit settlement',
      rows: [
        { label: 'Deposit received', value: '₹15,000' },
        { label: 'Electricity dues', value: '− ₹620' },
        { label: 'Key not returned', value: '− ₹200' },
        { label: 'Refund to tenant', value: '₹14,180', tone: 'good' },
      ],
      foot: 'Paid by UPI',
    },
    problem: {
      heading: 'Why the last day turns sour',
      body: 'Most deposit fights come from surprise, not from the amount.',
      points: [
        'The deposit was counted as income in the month it came and has been spent',
        'Nobody can find how much was taken eleven months ago',
        'Deductions are announced at the gate with no list',
        'The tenant leaves a one-star review over ₹800',
      ],
    },
    capabilities: [
      { title: 'Never mixed with rent', body: 'The deposit sits on the tenant’s record and is not counted in rent collected.' },
      { title: 'Refunds you owe', body: 'After check-out, the deposit is marked as due for refund, and the dashboard shows the total you need to pay back.' },
      { title: 'Deductions with reasons', body: 'Pick from pending rent, electricity dues, damage, cleaning, key not returned or short notice, or write your own.' },
      { title: 'A settlement to share', body: 'Deposit, each deduction and the final refund go into one message you can send or copy.' },
    ],
    steps: [
      { title: 'Save the deposit at check-in', body: 'Enter the amount received along with the rent.' },
      { title: 'Check the tenant out', body: 'The bed is freed and the deposit becomes due for refund.' },
      { title: 'Inspect the room together', body: 'Agree on any deductions before you type them.' },
      { title: 'List deductions and refund', body: 'Send the money first, then record UPI, cash or bank.' },
      { title: 'Share the settlement', body: 'Send it on WhatsApp so that both sides have the same record.' },
    ],
    example: {
      heading: 'Example: a refund with two deductions',
      body: 'The deposit is ₹15,000. The last electricity reading comes to ₹620 and one key is missing, for which you charge ₹200. The refund is ₹14,180. The tenant gets the list on WhatsApp before leaving, and there is nothing left to discuss.',
    },
    compare: [
      { task: 'Deposit amount', manual: 'Search old chats', runmypg: 'On the tenant record' },
      { task: 'Deductions', manual: 'Told verbally', runmypg: 'Listed with reasons' },
      { task: 'Refunds still to pay', manual: 'Remembered when the tenant calls', runmypg: 'Total shown on the dashboard' },
      { task: 'Proof of settlement', manual: 'A UPI screenshot', runmypg: 'Full breakdown on WhatsApp' },
    ],
    limit: 'You send the refund yourself. Deductions cannot be more than the deposit, so if the tenant owes more than that, collect the difference separately.',
    faqs: [
      { q: 'How much deposit should a PG take?', a: 'One to two months’ rent is common, though it differs by city and state law may set limits. Write the amount and refund terms in your agreement.' },
      { q: 'Does unpaid rent come out of the deposit automatically?', a: 'No. Add it as a “Pending rent” deduction when you settle, so the tenant can see it.' },
      { q: 'Can I give a full refund?', a: 'Yes. Leave the deductions empty and the whole deposit is recorded as refunded.' },
      { q: 'Is the deposit counted in my profit?', a: 'No. Profit uses rent collected minus expenses. Deposits are kept out of it.' },
    ],
    related: ['move-out-notice', 'tenant-management', 'part-payments-receipts', 'tenant-documents'],
    solution: '/tenant-management-software',
    blog: ['pg-security-deposit', 'pg-security-deposit-move-out-management-2026'],
    tool: 'pg-deposit-settlement-calculator',
  },
  {
    slug: 'whatsapp-rent-reminders',
    name: 'WhatsApp rent reminders',
    group: 'money',
    title: 'WhatsApp Rent Reminders for PG Owners (Free)',
    description:
      'Open a ready WhatsApp rent reminder for any pending PG bill, with the exact balance and a UPI payment link. You review it and send. Free to use.',
    h1: 'WhatsApp rent reminders, ready to send',
    lead:
      'You know who has not paid. Writing the same polite message twelve times is the part you put off. Tap once and it is written, with the right name, month and balance.',
    card: 'A polite message with the exact balance and an optional UPI link.',
    question: 'How do I send PG rent reminders on WhatsApp?',
    answer:
      'Open Payments, tap WhatsApp reminder on a pending bill and the message opens in your own WhatsApp with the tenant’s name, month and balance. You read it and press send.',
    preview: {
      title: 'To: Sneha',
      rows: [
        { label: 'Month', value: 'January 2027' },
        { label: 'Balance', value: '₹8,500', tone: 'warn' },
        { label: 'Pay by UPI', value: 'Link included', tone: 'good' },
      ],
      foot: 'Opens in your WhatsApp. You press send.',
    },
    problem: {
      heading: 'Why chasing rent feels so tiring',
      body: 'It is not one difficult message. It is the same small message, every month, to the same people.',
      points: [
        'You check the register, then the bank app, then type',
        'A “rent due” message in the group embarrasses some and is ignored by the rest',
        'You ask for the full rent from someone who already paid half',
        'The tenant replies “send UPI ID” and it all starts again',
      ],
    },
    capabilities: [
      { title: 'The right amount every time', body: 'The reminder uses the current balance. If ₹4,000 of ₹8,500 is paid, it asks for ₹4,500.' },
      { title: 'A UPI link inside', body: 'Save your UPI ID in Settings and the message includes a payment page. It opens Google Pay, PhonePe or Paytm with the amount filled in, and also shows a QR code.' },
      { title: 'From your own number', body: 'Tenants see a message from you, not from an unknown company number.' },
      { title: 'You stay in control', body: 'Edit the text, skip someone who already called, or wait a day. Nothing goes out without you.' },
    ],
    steps: [
      { title: 'Add your UPI ID', body: 'This is optional. Do it once for each property in Settings.' },
      { title: 'Open the pending list', body: 'Record the payments you have already received first.' },
      { title: 'Tap WhatsApp reminder', body: 'The chat with that tenant opens with the message typed.' },
      { title: 'Send, then record', body: 'When the money arrives in your bank, record the payment and share the receipt.' },
    ],
    example: {
      heading: 'Example: twelve pending tenants on the 6th',
      body: 'You open Payments with your morning tea. Two tenants told you they will pay tonight, so you skip them. For the other ten you tap, glance and send. Each message has its own amount, and those with a link can pay without asking for your UPI ID.',
    },
    compare: [
      { task: 'Writing the message', manual: 'Type or copy and edit names', runmypg: 'Filled from the bill' },
      { task: 'Amount after part payment', manual: 'Work out the balance', runmypg: 'Balance used automatically' },
      { task: 'Sharing UPI details', manual: 'Sent again every month', runmypg: 'Link and UPI ID in the message' },
      { task: 'Privacy', manual: 'Names called out in the group', runmypg: 'One-to-one chat' },
    ],
    limit: 'Reminders are not sent on a schedule, and there is no bulk sending. The UPI link pays you directly, so you still mark the bill as paid after checking your bank.',
    faqs: [
      { q: 'Are reminders sent automatically?', a: 'No. RunMyPG prepares each message and you send it from your WhatsApp.' },
      { q: 'Is there a charge per message?', a: 'No. Messages go from your own WhatsApp, so there are no credits to buy.' },
      { q: 'Does RunMyPG take a cut of UPI payments?', a: 'No. The link opens the tenant’s UPI app and the money goes straight to your UPI ID.' },
      { q: 'What if a tenant’s number is not on WhatsApp?', a: 'WhatsApp will tell you when the chat opens. Call them or send a normal text instead.' },
    ],
    related: ['rent-bills', 'part-payments-receipts', 'late-fees', 'broadcast-notices'],
    solution: '/pg-rent-collection-software',
    blog: ['pg-rent-reminders-india', 'pg-rent-collection'],
    tool: 'pg-whatsapp-message-generator',
  },
];
