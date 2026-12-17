import type { BlogPost } from './blog';

/**
 * Feature guides: what each RunMyPG feature does and the owner problem it solves.
 * Only describe shipped behaviour (see GEO_FEATURES / GEO limits in geo.ts).
 */
export const FEATURE_POSTS: BlogPost[] = [
  {
    slug: 'runmypg-features-guide-pg-owners',
    title: 'RunMyPG Feature Guide: Every Tool a PG Owner Gets and How Each One Helps',
    description:
      'Start here: every RunMyPG feature for Indian PG and hostel owners, from bed map and rent bills to receipts, late fees, caretakers and profit.',
    category: 'Guides',
    date: '2026-12-17',
    readMins: 12,
    blocks: [
      {
        type: 'p',
        text: 'Most PG owners run the business from three places at once: a register at the desk, an Excel sheet at home and a WhatsApp chat on the phone. Each one is a little out of date, and the gaps cost money: a bed that stayed empty for two weeks, a tenant who paid half and was never chased for the rest, a deposit argument at move-out. RunMyPG puts all of it in one owner account that works on the website and on the Android app. This guide walks through every feature, what it does, and the exact problem it fixes.',
      },
      {
        type: 'h2',
        text: 'Who RunMyPG is for',
      },
      {
        type: 'ul',
        items: [
          'Owners of paying guest houses, hostels, co-living homes and rooms rented by the bed in India',
          'One building or several: each property keeps its own rooms, tenants and money, behind one login',
          'Owners who manage on the phone during rounds and on a laptop at night',
          'RunMyPG is free to use. No credit card is needed to sign up',
        ],
      },
      {
        type: 'h2',
        text: '1. Live bed map: know every empty bed without walking the floor',
      },
      {
        type: 'p',
        text: 'You add your rooms and the beds inside each room once. After that every bed shows as occupied, empty or leaving soon. When someone calls asking for a bed, you answer from the phone in five seconds instead of checking with the caretaker. Because tenants are placed on a specific bed, two people can never be booked into the same bed by mistake.',
      },
      {
        type: 'h2',
        text: '2. Tenant profiles: one record per person',
      },
      {
        type: 'p',
        text: 'Each tenant has a profile with phone number, bed, monthly rent, security deposit, every bill and payment, and the history of room changes. You stop searching chats for “what rent did we agree with him?”. When a tenant vacates, the bed is freed on the map automatically.',
      },
      {
        type: 'h2',
        text: '3. Monthly rent bills: paid vs pending at a glance',
      },
      {
        type: 'p',
        text: 'Create the month’s rent bills for every active tenant in one go. The dashboard splits the month into paid and pending, so on the 5th of the month you know exactly who to call. Electricity can be added to the same bill (see sub-meter billing below), so the tenant sees one amount.',
      },
      {
        type: 'h2',
        text: '4. Part payments and numbered receipts',
      },
      {
        type: 'p',
        text: 'Tenants often pay ₹4,000 now and ₹3,000 next week. Record each payment as UPI, cash or bank, full or part. The balance stays due on the bill until it is cleared, so the half payment is never forgotten. Every payment gets a numbered receipt you can share on WhatsApp, or print and save as PDF from the website. Receipts end most “I already paid you” disputes.',
      },
      {
        type: 'h2',
        text: '5. Automatic late fees with a grace period',
      },
      {
        type: 'p',
        text: 'Set a one-time or per-day late fee, the number of grace days and an optional maximum. After the grace period the fee is added to unpaid bills on its own, so you do not have to calculate it or argue about it. If a regular tenant had a genuine problem, waive the fee on that one bill.',
      },
      {
        type: 'h2',
        text: '6. Electricity sub-meter billing',
      },
      {
        type: 'p',
        text: 'Enter the previous and current reading for the room. RunMyPG multiplies the units by your rate and adds the amount to the tenant’s bill. No more calculator on the back of the register, and the tenant can see the readings behind the number.',
      },
      {
        type: 'h2',
        text: '7. WhatsApp rent reminders and notices from your own number',
      },
      {
        type: 'p',
        text: 'For every pending bill, RunMyPG prepares a polite reminder with the amount and opens it in WhatsApp. You read it and press send, from your own number, so tenants see a message from you and not from an unknown company. Notices like “water off on Sunday 10–2” work the same way, with ready templates and the numbers of all current occupants. Nothing is sent automatically without you.',
      },
      {
        type: 'h2',
        text: '8. Security deposits kept apart from rent',
      },
      {
        type: 'p',
        text: 'The deposit sits on the tenant record, separate from monthly rent, so it is never counted as income by mistake. At move-out you mark it refunded with any deductions, and the conversation ends with a clear number.',
      },
      {
        type: 'h2',
        text: '9. Enquiry tracker: turn calls into check-ins',
      },
      {
        type: 'p',
        text: 'Every call and walk-in gets logged with phone, budget and source. Book a visit or a call-back, see who is due today, and when the person decides, convert the enquiry into a check-in with details already filled. Enquiries stop dying in your call log, and because the source is saved on each one, you can see where your tenants come from.',
      },
      {
        type: 'h2',
        text: '10. Move-out notice: line up the next tenant early',
      },
      {
        type: 'p',
        text: 'When a tenant says they are leaving, set the planned date. The bed shows “Leaving soon” on the bed map and dashboard, so you can show it to enquiries before it is empty. The gap between one tenant leaving and the next one moving in is where most PGs lose money.',
      },
      {
        type: 'h2',
        text: '11. Room and bed transfer',
      },
      {
        type: 'p',
        text: 'A tenant wants to shift from a 3-sharing room to a 2-sharing one? Move them to an empty bed in the same PG, change the rent if needed, and their bills, deposit and room history move with them. No deleting and re-adding, no lost history.',
      },
      {
        type: 'h2',
        text: '12. Guest and short stays',
      },
      {
        type: 'p',
        text: 'Rent an empty bed by the night for a visiting parent or a short-stay guest. Bookings are date-checked, so a night guest is never placed on a bed that a monthly tenant is moving into.',
      },
      {
        type: 'h2',
        text: '13. Tenant documents, stored privately',
      },
      {
        type: 'p',
        text: 'A checklist for ID proof, photo, rent agreement and police verification shows what is missing for each tenant. Upload a photo or PDF from the phone. Files are private and open only through short-lived links, so they are not lying in a shared gallery or a WhatsApp group.',
      },
      {
        type: 'h2',
        text: '14. Maintenance requests',
      },
      {
        type: 'p',
        text: 'Leaking tap, Wi-Fi down, broken lock: log it with a priority and track it until it is closed. The caretaker can update the status, and you can see what is still open without asking.',
      },
      {
        type: 'h2',
        text: '15. Expenses and real monthly profit',
      },
      {
        type: 'p',
        text: 'Record electricity, water, maintenance, grocery, salaries and other spends. The dashboard shows rent collected minus expenses for each month, so you know whether the PG actually made money, not only how much came in.',
      },
      {
        type: 'h2',
        text: '16. Staff salary',
      },
      {
        type: 'p',
        text: 'Keep a list of staff with monthly salary and pay day. RunMyPG shows whose salary is due, and recording the payment adds it as an expense, so profit stays correct without double entry.',
      },
      {
        type: 'h2',
        text: '17. Caretaker login without access to money',
      },
      {
        type: 'p',
        text: 'Invite your caretaker by email. They can see bed availability, check tenants in and out, log enquiries and update maintenance requests. They cannot see rent, payments or expenses. Remove access in one tap the day they leave.',
      },
      {
        type: 'h2',
        text: '18. Multiple properties with one login',
      },
      {
        type: 'p',
        text: 'Add every PG you run and switch between them from the top of the screen. Each building keeps its own beds, tenants, bills and expenses, so numbers never mix.',
      },
      {
        type: 'h2',
        text: '19. Excel import, export and reports',
      },
      {
        type: 'p',
        text: 'Already have a tenant sheet? Fill the CSV template and import tenants once instead of typing each one. Export the tenant list, collections and occupancy reports anytime as CSV. Import, export and reports are on the website.',
      },
      {
        type: 'h2',
        text: '20. Android app on the same account',
      },
      {
        type: 'p',
        text: 'The Android app uses the same login and the same data as the website. Do rounds with the phone: check an empty bed, mark rent paid when cash lands, start a check-in from the bed. Do setup and month-end review on the laptop.',
      },
      {
        type: 'h2',
        text: 'What RunMyPG does not do (so you know what to expect)',
      },
      {
        type: 'ul',
        items: [
          'It is not a payment gateway: tenants pay you directly by UPI, cash or bank, and you mark the bill paid',
          'It does not send WhatsApp or SMS on its own: you review and send every message from your number',
          'There is no tenant login or tenant app: logins are for owners and the caretakers they invite',
          'It is not a listing site: it does not bring you tenants, it helps you manage the ones who call',
        ],
      },
      {
        type: 'h2',
        text: 'Where to start',
      },
      {
        type: 'p',
        text: 'Sign up free, add one property, its rooms and beds, then check in your current tenants. That alone gives you a live bed map and this month’s pending rent. Add the rest (late fees, caretaker, expenses) one by one as you need them. Our one-evening setup guide walks through it step by step.',
      },
    ],
  },
  {
    slug: 'set-up-pg-on-runmypg-first-evening',
    title: 'Set Up Your PG on RunMyPG in One Evening: A Step-by-Step Checklist',
    description:
      'A simple order to set up your PG in RunMyPG: property, rooms, beds, tenants, rent bills and reminders. Done in one evening, free to use.',
    category: 'Guides',
    date: '2026-12-16',
    readMins: 7,
    blocks: [
      {
        type: 'p',
        text: 'The biggest mistake when moving a PG to software is starting with the tenants. If rooms and beds are not right first, tenants land on the wrong bed and the numbers never match the building. Follow this order and you can be done in one evening.',
      },
      {
        type: 'h2',
        text: 'Step 1: Add the property',
      },
      {
        type: 'p',
        text: 'Sign up with your email, then add your PG with its name, city and the day of the month rent is due. If you run more than one PG, add the rest later. Each one stays separate and you switch between them.',
      },
      {
        type: 'h2',
        text: 'Step 2: Add rooms and beds exactly as they are on site',
      },
      {
        type: 'ul',
        items: [
          'Use the room numbers painted on the doors, so the caretaker recognises them',
          'Add one bed for each real bed: a 3-sharing room has three beds',
          'Walk the floor once with the phone if you are not sure; the Android app uses the same account',
        ],
      },
      {
        type: 'h2',
        text: 'Step 3: Check in current tenants',
      },
      {
        type: 'p',
        text: 'Open an empty bed and add the tenant there: name, phone, monthly rent and security deposit. Starting from the bed means the bed map is right from day one. If you have 30 or more tenants in an Excel sheet, use the CSV import on the website instead of typing them one by one.',
      },
      {
        type: 'h2',
        text: 'Step 4: Create this month’s bills',
      },
      {
        type: 'p',
        text: 'Generate rent bills for all active tenants. Mark the ones who have already paid, with UPI, cash or bank, and record part payments where someone paid only some of it. The pending list that is left is your collection list for the week.',
      },
      {
        type: 'h2',
        text: 'Step 5: Send reminders to the pending list',
      },
      {
        type: 'p',
        text: 'From each pending bill, open the ready WhatsApp reminder, check it, and send it from your number. Share the numbered receipt when the money comes in.',
      },
      {
        type: 'h2',
        text: 'Next week: switch on the extras',
      },
      {
        type: 'ul',
        items: [
          'Late fee rules: grace days, one-time or per-day fee, and a cap',
          'Electricity readings, if rooms have sub-meters',
          'Caretaker login, so they can check people in without seeing the money',
          'Expenses and staff salaries, to see real monthly profit',
          'Tenant documents: upload ID proof and agreements still sitting in your gallery',
        ],
      },
      {
        type: 'p',
        text: 'RunMyPG is free to use, so there is no trial clock running while you set up. Go at your own pace.',
      },
    ],
  },
  {
    slug: 'pg-part-payments-receipts-late-fees',
    title: 'Part Payments, Rent Receipts and Late Fees: Collect PG Rent Without Arguments',
    description:
      'How RunMyPG records part payments, issues numbered rent receipts and adds late fees after a grace period, so PG owners collect rent without disputes.',
    category: 'Rent & Bills',
    date: '2026-12-15',
    readMins: 7,
    blocks: [
      {
        type: 'p',
        text: 'Rent disputes in a PG are rarely about big money. They are about memory: “I gave you ₹3,000 in cash last Tuesday”, “you said the late fee was waived”, “electricity was included this month”. Three small features remove almost all of these arguments.',
      },
      {
        type: 'h2',
        text: 'Part payments: the balance never disappears',
      },
      {
        type: 'p',
        text: 'When a tenant pays only part of the bill, record that amount and the method: UPI, cash or bank. The bill stays open with the balance due. On your pending list that tenant still shows, with the exact amount left, until the last rupee is in. Nobody has to remember it.',
      },
      {
        type: 'h2',
        text: 'Numbered receipts for every payment',
      },
      {
        type: 'ul',
        items: [
          'Every payment, full or part, gets its own receipt number',
          'Share the receipt on WhatsApp in one tap from the phone',
          'On the website, print it or save it as PDF for your files',
          'When a tenant says “I paid”, you both look at the same receipt',
        ],
      },
      {
        type: 'h2',
        text: 'Late fees that apply themselves',
      },
      {
        type: 'p',
        text: 'Decide your rule once: a one-time fee or a per-day fee, how many grace days, and the maximum it can reach. After the grace period, RunMyPG adds the fee to unpaid bills. Because the rule is the same for everyone, tenants stop treating the late fee as negotiable. When you want to be kind to a good tenant, waive it on that single bill.',
      },
      {
        type: 'h2',
        text: 'Electricity on the same bill',
      },
      {
        type: 'p',
        text: 'Enter sub-meter readings and the units multiplied by your rate land on the tenant’s bill. One bill, one amount, one receipt.',
      },
      {
        type: 'h2',
        text: 'Reminders that sound like you',
      },
      {
        type: 'p',
        text: 'For every pending bill, a reminder with the amount is ready to open in WhatsApp. You check it and send it from your own number. RunMyPG is not a payment gateway: money goes straight from tenant to you, and you mark it paid.',
      },
    ],
  },
  {
    slug: 'pg-enquiry-tracker-fill-beds-faster',
    title: 'From Enquiry to Check-In: How RunMyPG Helps You Fill Empty PG Beds Faster',
    description:
      'Use the enquiry tracker, move-out notice and live bed map in RunMyPG to follow up every caller and fill a PG bed before it sits empty for weeks.',
    category: 'Operations',
    date: '2026-12-14',
    readMins: 7,
    blocks: [
      {
        type: 'p',
        text: 'A bed at ₹7,000 a month that stays empty for three weeks costs about ₹5,000. Most of that loss is not because nobody wanted the bed. It is because the caller from last Tuesday was never called back, or the room was shown only after the old tenant had already left. These features close those gaps.',
      },
      {
        type: 'h2',
        text: 'Log every enquiry the moment it comes',
      },
      {
        type: 'p',
        text: 'Phone calls and walk-ins go into the enquiry tracker with phone, budget and where they heard about you. You or the caretaker can add them, on the phone or the website. Nothing lives only in the call log anymore.',
      },
      {
        type: 'h2',
        text: 'Visits and call-backs with a due date',
      },
      {
        type: 'ul',
        items: [
          'Book a visit or a call-back with a date',
          'See who is due today, every morning',
          'When the person decides, convert the enquiry into a check-in with their details already filled',
          'The source is saved on every enquiry, so you can see where tenants come from',
        ],
      },
      {
        type: 'h2',
        text: 'Show the bed before it is empty',
      },
      {
        type: 'p',
        text: 'When a tenant gives notice, set their planned leaving date. The bed shows “Leaving soon” on the bed map and dashboard. Share it with this week’s enquiries, so the new tenant moves in close to the day the old one leaves.',
      },
      {
        type: 'h2',
        text: 'Answer “any bed free?” in seconds',
      },
      {
        type: 'p',
        text: 'The live bed map shows occupied, empty and leaving-soon beds for every room. When a caller asks for a 2-sharing near the window, you answer while they are still on the line.',
      },
      {
        type: 'h2',
        text: 'Use the gaps: short stays and transfers',
      },
      {
        type: 'p',
        text: 'If a bed will be empty for a few nights, rent it as a guest stay; bookings are date-checked against your monthly tenants. If a tenant wants a different room, transfer them to an empty bed and keep their bills and deposit attached, which often frees the bed that is easier to rent.',
      },
    ],
  },
  {
    slug: 'pg-tenant-documents-transfer-move-out',
    title: 'Tenant Documents, Room Transfers and Move-Outs: Keep Every PG Tenant Record Clean',
    description:
      'Store tenant ID proof and agreements privately, shift tenants between rooms and close move-outs with a clear deposit refund, all on one RunMyPG record.',
    category: 'Operations',
    date: '2026-12-13',
    readMins: 6,
    blocks: [
      {
        type: 'p',
        text: 'A tenant’s life in your PG has three moments where records usually break: the paperwork at check-in, the room change in the middle, and the deposit at the end. RunMyPG keeps all three on the same tenant record.',
      },
      {
        type: 'h2',
        text: 'Check-in: a documents checklist, not a gallery',
      },
      {
        type: 'ul',
        items: [
          'Checklist for ID proof, photo, rent agreement and police verification',
          'See at a glance which tenants are missing what',
          'Upload a photo or PDF straight from the phone',
          'Files are private and open only through short-lived links',
          'Your caretaker can collect documents at check-in too',
        ],
      },
      {
        type: 'h2',
        text: 'Middle of the stay: room and bed transfers',
      },
      {
        type: 'p',
        text: 'Move a tenant to an empty bed in the same PG and change the rent if the new room costs more or less. Bills, payments, deposit and documents stay with them, and the room change is saved in their history. The bed map updates both beds at once.',
      },
      {
        type: 'h2',
        text: 'End of the stay: notice, vacate, deposit',
      },
      {
        type: 'p',
        text: 'Record the planned leaving date when notice is given, so the bed shows as leaving soon. On the last day, clear any pending bills, vacate the tenant to free the bed, and mark the security deposit refunded with any deductions. Because the deposit was never mixed with rent, the refund number is easy to explain.',
      },
      {
        type: 'h2',
        text: 'Why one record matters',
      },
      {
        type: 'p',
        text: 'When a tenant comes back six months later with a question, or the police ask for a verification copy, you open one profile instead of searching a register, a chat and a drive folder.',
      },
    ],
  },
  {
    slug: 'pg-caretaker-staff-salary-expenses-profit',
    title: 'Caretaker Login, Staff Salary and Expenses: See Real PG Profit Without Sharing the Money',
    description:
      'Give your PG caretaker a login without rent access, track staff salaries and expenses, and see rent minus costs as real monthly profit in RunMyPG.',
    category: 'Operations',
    date: '2026-12-12',
    readMins: 6,
    blocks: [
      {
        type: 'p',
        text: 'Most owners can tell you how much rent came in this month. Far fewer can tell you what was left after electricity, water, groceries, repairs and staff salaries. And many do not want the caretaker to see either number. RunMyPG handles both.',
      },
      {
        type: 'h2',
        text: 'Caretaker login: the work, not the money',
      },
      {
        type: 'ul',
        items: [
          'Invite your caretaker by email; they use the website or the Android app',
          'They can see bed availability, check tenants in and out, log enquiries and update maintenance requests',
          'They cannot see rent, payments or expenses',
          'Remove their access in one tap when they leave',
        ],
      },
      {
        type: 'h2',
        text: 'Maintenance requests the caretaker can close',
      },
      {
        type: 'p',
        text: 'Complaints get logged with a priority. The caretaker updates the status as work is done, and you see what is still open without calling anyone.',
      },
      {
        type: 'h2',
        text: 'Staff salary without a separate notebook',
      },
      {
        type: 'p',
        text: 'Add each staff member with monthly salary and pay day. RunMyPG shows whose salary is due. When you pay, record it once and it becomes a salary expense automatically.',
      },
      {
        type: 'h2',
        text: 'Expenses and real profit',
      },
      {
        type: 'p',
        text: 'Log electricity, water, maintenance, grocery and other spends as they happen. The dashboard shows rent collected minus expenses for each month. If you run more than one PG, each property has its own numbers, so you can see which building actually earns.',
      },
      {
        type: 'h2',
        text: 'Reports for month-end',
      },
      {
        type: 'p',
        text: 'On the website, open collection and occupancy reports and export them as CSV for your accountant or your own records.',
      },
    ],
  },
];
