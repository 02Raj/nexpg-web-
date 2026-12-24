import type { FeaturePage } from './types';

/** Beds & tenants. Describe shipped behaviour only. */
export const BED_FEATURES: FeaturePage[] = [
  {
    slug: 'bed-occupancy-map',
    name: 'Bed-level occupancy map',
    group: 'beds',
    title: 'PG Bed Occupancy Map: See Empty Beds Live',
    description:
      'See every occupied, empty and leaving-soon bed in your PG, room by room. A free bed occupancy map for Indian PG and hostel owners on web and Android.',
    h1: 'Bed occupancy map for PGs and hostels',
    lead:
      'A 3-sharing room with two tenants is not “full” and it is not “vacant”. The bed map shows each bed on its own, so you know exactly what you can rent out today and what frees up next.',
    card: 'Every room and bed on one screen: occupied, empty or leaving soon.',
    question: 'How do I see which beds are empty in my PG?',
    answer:
      'Add your rooms and the beds inside them once, then open Beds in RunMyPG on the web or Android app. Every bed shows as empty or carries the tenant’s name, along with a leaving date if notice has been given.',
    preview: {
      title: 'Room 204 · 3-sharing',
      rows: [
        { label: 'Bed A', value: 'Rohit' },
        { label: 'Bed B', value: 'Empty', tone: 'good' },
        { label: 'Bed C', value: 'Leaving 31 Jan', tone: 'warn' },
      ],
      foot: '2/3 filled',
    },
    problem: {
      heading: 'Why “room full” is the wrong question',
      body: 'Indian PGs earn by the bed, but most registers are kept by the room. That one mismatch hides vacancies in plain sight.',
      points: [
        'A shared room is written as occupied while one of its beds earns nothing',
        'A caller asks for 2-sharing and you have to ring the caretaker before you can answer',
        'Two people promise the same bed to two different tenants',
        'You learn that a bed is free only after the old tenant has already gone',
      ],
    },
    capabilities: [
      { title: 'Beds grouped by room', body: 'Each room lists its beds with a filled count such as 2/3, so half-empty sharing rooms stand out straight away.' },
      { title: 'The tenant’s name on the bed', body: 'An occupied bed shows who sleeps there. Open it to reach that tenant’s rent, deposit and documents.' },
      { title: 'Leaving-soon dates', body: 'When a tenant gives notice, their date appears on the bed. You can offer it to the next person before it is empty.' },
      { title: 'Check in from an empty bed', body: 'Start adding a tenant from the empty bed itself, so the person always lands on the right one.' },
    ],
    steps: [
      { title: 'Add your rooms', body: 'Use the same numbers that are painted on the doors, so your caretaker recognises them.' },
      { title: 'Set the beds in each room', body: 'A 3-sharing room gets three beds. Setup supports up to eight beds per room.' },
      { title: 'Place your current tenants', body: 'Tap an empty bed and add the person, or import everyone from a CSV on the web.' },
      { title: 'Let the map keep itself right', body: 'Check-ins, transfers and move-outs all change the bed, so there is no second sheet to update.' },
    ],
    example: {
      heading: 'Example: a caller wants a bed from the 1st',
      body: 'You are at the vegetable market when someone asks for a 2-sharing bed from 1 February. The map shows nothing empty in 2-sharing today, but Bed B in room 108 says Leaving 31 Jan. You offer a visit this evening instead of saying “I will check and call back”.',
    },
    compare: [
      { task: 'Counting empty beds', manual: 'Walk the floors or call the caretaker', runmypg: 'Open Beds and read the map' },
      { task: 'Half-empty sharing rooms', manual: 'Marked “occupied” in the register', runmypg: 'Shown as 2/3 filled' },
      { task: 'Beds that free up soon', manual: 'Remembered, or found out late', runmypg: 'Leaving date shown on the bed' },
      { task: 'After a move-out', manual: 'Update the sheet by hand', runmypg: 'Bed turns empty at check-out' },
    ],
    limit: 'The map is for you and your caretaker. It does not publish vacancies online or list your PG for people searching for a room.',
    faqs: [
      { q: 'Can one room have a mix of occupied and empty beds?', a: 'Yes. Every bed has its own status, which is the point of the map. A room is never forced to be fully vacant or fully occupied.' },
      { q: 'Can my caretaker see the bed map?', a: 'Yes. A caretaker you invite can see occupied and empty beds and check tenants in and out, without seeing rent payments or expenses.' },
      { q: 'Can I add more rooms later?', a: 'Yes. Add rooms and beds at any time from Settings. There is no limit on the number of rooms or beds.' },
      { q: 'Does the map work for more than one PG?', a: 'Yes. Each property has its own map. Switch property and you see only that building’s rooms.' },
    ],
    related: ['move-out-notice', 'room-bed-transfer', 'tenant-management', 'enquiry-tracker'],
    solution: '/room-and-bed-management',
    blog: ['track-pg-occupancy', 'how-to-fill-pg-vacant-rooms'],
    tool: 'pg-profit-calculator',
  },
  {
    slug: 'tenant-management',
    name: 'Tenant management',
    group: 'beds',
    title: 'PG Tenant Records: Bed, Rent & Deposit',
    description:
      'Keep each PG tenant’s bed, phone, rent, deposit, bills and room history on one record. Free tenant management for Indian owners on web and Android.',
    h1: 'One record for every PG tenant',
    lead:
      'What rent did we agree? Which bed? How much deposit do I hold? RunMyPG answers all three from one tenant profile, from check-in day until the deposit is settled.',
    card: 'Bed, phone, rent, deposit, bills and room history on one profile.',
    question: 'What does a PG tenant record include in RunMyPG?',
    answer:
      'Each tenant is tied to a specific bed and carries their phone number, joining date, monthly rent and security deposit. Their bills, payments, documents and room changes build up on the same profile.',
    preview: {
      title: 'Ankit Verma · Room 101, Bed A',
      rows: [
        { label: 'Monthly rent', value: '₹8,500' },
        { label: 'Deposit held', value: '₹17,000' },
        { label: 'January bill', value: 'Paid', tone: 'good' },
      ],
      foot: 'Joined 4 Aug 2026',
    },
    problem: {
      heading: 'Where tenant details usually go missing',
      body: 'Details are collected once, at check-in, when everyone is in a hurry. Months later you need them and they are spread over four places.',
      points: [
        'The phone number is in your contacts as “Ankit PG 2”',
        'The agreed rent is somewhere in a WhatsApp chat',
        'The deposit is in last year’s diary',
        'The joining date is a guess, so the first month’s rent is a guess too',
      ],
    },
    capabilities: [
      { title: 'A person on a real bed', body: 'You add a tenant to an empty bed, not to a loose list. The bed map and the tenant list cannot disagree.' },
      { title: 'Rent and deposit agreed on day one', body: 'Monthly rent and security deposit are saved at check-in, and every later bill starts from that rent.' },
      { title: 'Full money history', body: 'Open the profile to see bills, payments and receipts. On the web you can also open an account statement for that tenant.' },
      { title: 'A clean check-out', body: 'Vacating a tenant frees the bed and marks the deposit as due for refund. The old record stays for later questions.' },
    ],
    steps: [
      { title: 'Pick an empty bed', body: 'Start from the bed map or from Add tenant.' },
      { title: 'Fill the basics', body: 'Name, phone, joining date, monthly rent and deposit. Enter 0 if you did not take a deposit.' },
      { title: 'Collect the papers', body: 'Tick off or upload ID proof, photo, agreement and police verification.' },
      { title: 'Run the month', body: 'Bills, part payments and receipts attach themselves to this profile.' },
      { title: 'Check out', body: 'Vacate the tenant, then settle the deposit with any deductions listed.' },
    ],
    example: {
      heading: 'Example: a tenant who joined mid-month',
      body: 'Priya joins on 16 June at ₹9,000 a month. June has 30 days and Priya stays for 15 of them, so the first bill is ₹4,500, marked as pro-rated. From July the bill is the full ₹9,000. You did not work anything out on paper.',
    },
    compare: [
      { task: 'Finding the agreed rent', manual: 'Scroll through an old chat', runmypg: 'On the tenant profile' },
      { task: 'First month, joined late', manual: 'Divide by 30 and hope they agree', runmypg: 'Pro-rated from the joining date' },
      { task: 'Deposit held', manual: 'Look for the diary page', runmypg: 'Saved beside the rent' },
      { task: 'After they leave', manual: 'Row deleted from the sheet', runmypg: 'Record kept and marked vacated' },
    ],
    limit: 'RunMyPG does not verify Aadhaar or file police verification for you, and tenants do not get a login. It keeps your record of them.',
    faqs: [
      { q: 'Do tenants need to install an app?', a: 'No. Only you and your caretakers log in. Tenants get receipts and reminders from you on WhatsApp.' },
      { q: 'Can I search tenants by name or phone?', a: 'Yes. In Payments you can find a tenant’s bill by name or phone number, and the tenant list shows everyone in the selected PG.' },
      { q: 'What happens to a tenant’s data after move-out?', a: 'The profile is marked vacated and the bed becomes empty. Bills, payments and the deposit settlement stay on record.' },
      { q: 'Can I add tenants in bulk?', a: 'Yes, on the web console. Fill the CSV template with one tenant per row and upload it, after your rooms and beds exist.' },
    ],
    related: ['tenant-documents', 'security-deposits', 'rent-bills', 'room-bed-transfer'],
    solution: '/tenant-management-software',
    blog: ['pg-tenant-documents-transfer-move-out', 'pg-tenant-verification-india'],
    tool: 'pg-admission-form-generator',
  },
  {
    slug: 'room-bed-transfer',
    name: 'Room and bed transfer',
    group: 'beds',
    title: 'PG Room & Bed Transfer Without Lost Records',
    description:
      'Shift a PG tenant to another room or bed and keep their bills, deposit and history. Update the rent in the same step. Free on web and Android.',
    h1: 'Shift a tenant to another room without losing their history',
    lead:
      'Someone wants to move from 3-sharing to 2-sharing. Choose the new bed, set the new rent if it changes, and everything else comes along with them.',
    card: 'Move someone to an empty bed; bills, deposit and history stay with them.',
    question: 'How do I change a tenant’s room in RunMyPG?',
    answer:
      'Open the tenant, tap Change room / bed and pick any empty bed in the same PG. You can set a new monthly rent in the same step, and it applies from the next month’s bill.',
    preview: {
      title: 'Move Karan to…',
      rows: [
        { label: 'From', value: 'Room 302 · Bed C' },
        { label: 'To', value: 'Room 105 · Bed A', tone: 'good' },
        { label: 'Rent', value: '₹7,000 → ₹9,500' },
      ],
      foot: 'New rent starts with next month’s bill',
    },
    problem: {
      heading: 'A room change is where registers break',
      body: 'Room changes happen all the time: a friend joins, an AC room opens up, a roommate does not work out. In a sheet, each one is a cut-and-paste that can go wrong.',
      points: [
        'The old bed still shows as occupied, so nobody offers it',
        'The new rent is agreed verbally and billed at the old rate',
        'The tenant is deleted and added again, and the deposit entry vanishes',
        'Nobody remembers which room they were in when the fan broke',
      ],
    },
    capabilities: [
      { title: 'Only real vacancies are offered', body: 'The list shows empty beds in the same PG, grouped by room, so you cannot move someone onto an occupied bed.' },
      { title: 'Rent change in the same step', body: 'Set the new monthly rent while you move them. Bills already raised stay as they were.' },
      { title: 'Both beds update together', body: 'The old bed becomes empty and the new one shows the tenant. The map is correct as soon as you save.' },
      { title: 'Room history', body: 'Each move is saved on the tenant’s profile, which helps when you trace damage or an old complaint.' },
    ],
    steps: [
      { title: 'Open the tenant', body: 'Find them from the bed map or the tenant list.' },
      { title: 'Tap Change room / bed', body: 'Empty beds in this property are listed by room.' },
      { title: 'Pick the bed and check the rent', body: 'Leave the rent as it is or type the new amount.' },
      { title: 'Save the move', body: 'Both beds and the room history update at once.' },
    ],
    example: {
      heading: 'Example: freeing the bed that is easier to rent',
      body: 'You have one empty bed in a 2-sharing room, but most callers want 3-sharing at a lower price. A 3-sharing tenant has been asking to upgrade. You move them, raise the rent from ₹7,000 to ₹9,500, and now have the 3-sharing bed your callers were asking for.',
    },
    compare: [
      { task: 'Moving the record', manual: 'Cut and paste between tabs', runmypg: 'Pick the new bed and save' },
      { task: 'New rent', manual: 'Remember it at billing time', runmypg: 'Saved now, used from next month' },
      { task: 'Deposit', manual: 'Copied across by hand', runmypg: 'Stays on the tenant' },
      { task: 'Past rooms', manual: 'Not recorded', runmypg: 'Listed in room history' },
    ],
    limit: 'Transfers work between beds of the same property. To move someone to your other PG, vacate them there and check them in at the new building.',
    faqs: [
      { q: 'What happens to a bill already raised this month?', a: 'It does not change. If you agreed a difference for the current month, add it to the bill as a custom charge.' },
      { q: 'What if there is no empty bed?', a: 'RunMyPG will tell you there are no empty beds. Free one up or add a room first.' },
      { q: 'Can a caretaker change the rent during a move?', a: 'No. Changing the rent is for the owner only.' },
      { q: 'Can I swap two tenants?', a: 'You need one empty bed to do it. Move the first tenant to the empty bed, the second into the first one’s old bed, and then move the first tenant across.' },
    ],
    related: ['bed-occupancy-map', 'tenant-management', 'move-out-notice', 'rent-bills'],
    solution: '/room-and-bed-management',
    blog: ['pg-tenant-documents-transfer-move-out', 'track-pg-occupancy'],
    tool: 'pg-admission-form-generator',
  },
  {
    slug: 'move-out-notice',
    name: 'Move-out notice',
    group: 'beds',
    title: 'PG Move-Out & Notice Period Tracker',
    description:
      'Save each PG tenant’s leaving date, see the bed marked as leaving soon and line up the next tenant before it is empty. Free on web and Android.',
    h1: 'Track move-out notice before the bed goes empty',
    lead:
      '“Bhaiya, I am leaving next month” is useful only if someone writes it down. Save the date once, and the bed map and dashboard keep reminding you.',
    card: 'Save the leaving date and see the bed marked “Leaving soon”.',
    question: 'How do I track notice periods in a PG?',
    answer:
      'Open the tenant in RunMyPG and set their planned move-out date when they give notice. The bed is then flagged as leaving soon on the bed map and listed on your dashboard until you check them out.',
    preview: {
      title: 'Leaving soon',
      rows: [
        { label: 'Room 108 · B', value: '31 Jan', tone: 'warn' },
        { label: 'Room 204 · C', value: '10 Feb', tone: 'warn' },
        { label: 'Room 301 · A', value: '28 Feb', tone: 'warn' },
      ],
      foot: '3 beds will free up',
    },
    problem: {
      heading: 'The costly gap between two tenants',
      body: 'A bed rarely sits empty because nobody wants it. It sits empty because nobody knew it was about to be free.',
      points: [
        'Notice is given to the caretaker, who forgets to tell you',
        'You start showing the bed only after the old tenant has left',
        'The leaving date is disputed when the deposit is being settled',
        'A tenant changes their mind and the bed is already promised',
      ],
    },
    capabilities: [
      { title: 'One date per tenant', body: 'The form suggests 30 days from today, a common PG notice period. Change it to whatever you agreed.' },
      { title: 'Seen where you already look', body: 'The date shows on the bed itself and in a Leaving soon list on the dashboard, earliest first.' },
      { title: 'Change or cancel', body: 'If plans change, edit the date or cancel the notice. The bed goes back to normal.' },
      { title: 'Caretakers can record it', body: 'Tenants often tell the caretaker first. They can save the date without seeing your money.' },
    ],
    steps: [
      { title: 'Tenant gives notice', body: 'Open their profile and choose the move-out option.' },
      { title: 'Set the leaving date', body: 'Keep the suggested 30 days or pick another date.' },
      { title: 'Show the bed early', body: 'Match it with open enquiries who want to join around that date.' },
      { title: 'Check out on the day', body: 'Vacate the tenant when they actually leave, then settle the deposit.' },
    ],
    example: {
      heading: 'Example: what two saved weeks are worth',
      body: 'A bed rents at ₹8,000 a month. If it stays empty for 15 days after each move-out, you lose about ₹4,000 every time. In a PG with ten move-outs a year, that is roughly ₹40,000, and most of it can be saved by starting to show the bed two weeks earlier.',
    },
    compare: [
      { task: 'Recording notice', manual: 'Told to the caretaker, or in a chat', runmypg: 'Date on the tenant record' },
      { task: 'Upcoming vacancies', manual: 'Add them up from memory', runmypg: 'Leaving soon list on the dashboard' },
      { task: 'Tenant decides to stay', manual: 'Hope everyone hears about it', runmypg: 'Cancel the notice' },
      { task: 'Proof of the date', manual: 'Your word against theirs', runmypg: 'Saved leaving date' },
    ],
    limit: 'The bed does not empty itself on the planned date. You check the tenant out when they really leave, because plans in a PG do slip.',
    faqs: [
      { q: 'Does RunMyPG enforce a notice period?', a: 'No. Your notice period is between you and the tenant. RunMyPG records the date and lets you add a “Short notice” deduction when you settle the deposit.' },
      { q: 'Can I still collect rent from a tenant on notice?', a: 'Yes. They stay an active tenant until you check them out, so bills and reminders work as usual.' },
      { q: 'Can I give the bed to a new tenant before the old one leaves?', a: 'You can promise it and keep the enquiry open, but the new tenant is checked in only once the bed is empty.' },
      { q: 'What happens to the deposit?', a: 'When you check the tenant out, the deposit is marked as due for refund. You then settle it with any deductions.' },
    ],
    related: ['security-deposits', 'enquiry-tracker', 'bed-occupancy-map', 'room-bed-transfer'],
    solution: '/room-and-bed-management',
    blog: ['pg-move-out-notice-period-india', 'pg-security-deposit-move-out-management-2026'],
    tool: 'pg-deposit-settlement-calculator',
  },
  {
    slug: 'tenant-documents',
    name: 'Tenant documents',
    group: 'beds',
    title: 'PG Tenant Documents: ID, Agreement & Police Form',
    description:
      'A private checklist for each PG tenant: ID proof, photo, rent agreement and police verification. Upload photos or PDFs from your phone. Free to use.',
    h1: 'Tenant ID proof and agreements, kept private',
    lead:
      'Aadhaar photos do not belong in your phone gallery or a WhatsApp group. Keep them against the tenant, see what is still missing, and open a file only when you need it.',
    card: 'A checklist for ID proof, photo, agreement and police verification.',
    question: 'How should a PG owner store tenant ID proof?',
    answer:
      'Keep each file against the right tenant, in private storage that only you and your staff can open. RunMyPG does this with a four-item checklist and links that stop working after five minutes.',
    preview: {
      title: 'Documents · 2 of 4 done',
      rows: [
        { label: 'ID proof', value: 'Uploaded', tone: 'good' },
        { label: 'Photo', value: 'Uploaded', tone: 'good' },
        { label: 'Rent agreement', value: 'Missing', tone: 'warn' },
        { label: 'Police verification', value: 'Missing', tone: 'warn' },
      ],
      foot: 'Private to you and your caretakers',
    },
    problem: {
      heading: 'What usually happens to tenant papers',
      body: 'Most owners do collect ID proof. The trouble starts when someone asks to see it.',
      points: [
        'Photocopies sit in a file with no order and fade over time',
        'ID photos are mixed in with family pictures on your phone',
        'The caretaker has some, you have some, nobody has all',
        'You cannot tell which tenants never gave their papers',
      ],
    },
    capabilities: [
      { title: 'Four items for every tenant', body: 'ID proof, photo, rent agreement and police verification. The count shows how many are done.' },
      { title: 'Upload, or just tick', body: 'Attach a photo or PDF. If you keep a paper copy instead, tick the item so the checklist stays honest.' },
      { title: 'Private by default', body: 'Files are not public. Opening one creates a link that expires in five minutes.' },
      { title: 'Caretaker can collect', body: 'Your caretaker can take a photo of the ID at the gate during check-in and attach it on the spot.' },
    ],
    steps: [
      { title: 'Open the tenant’s Documents', body: 'You will see the four checklist items.' },
      { title: 'Add the file', body: 'Take a photo or choose a JPG, PNG, WebP or PDF under 5 MB.' },
      { title: 'Tick paper-only items', body: 'Useful for a police form that you hold as a stamped copy.' },
      { title: 'Follow up on what is missing', body: 'The checklist shows what to ask the tenant for.' },
    ],
    example: {
      heading: 'Example: the police station asks for a copy',
      body: 'An officer visits and asks for the papers of the tenant in room 203. You open the bed, open the tenant and open the ID proof. You do not search through a file cabinet, and you do not show anyone the rest of your gallery.',
    },
    compare: [
      { task: 'Finding one ID proof', manual: 'Search the file or phone gallery', runmypg: 'Open the tenant, open the file' },
      { task: 'Who has not submitted', manual: 'Go through every folder', runmypg: 'Checklist count per tenant' },
      { task: 'Privacy', manual: 'Photos forwarded on WhatsApp', runmypg: 'Private file, five-minute link' },
      { task: 'Caretaker collects papers', manual: 'Sends them to you to save', runmypg: 'Attaches them directly' },
    ],
    limit: 'RunMyPG stores your copies. It does not check Aadhaar, run eKYC, e-sign agreements or submit police verification. Follow the rules of your city and collect only what you need.',
    faqs: [
      { q: 'Which file types can I upload?', a: 'JPG, PNG or WebP photos and PDF files, up to 5 MB each.' },
      { q: 'Who can open tenant documents?', a: 'You and the caretakers you have invited for that property. Tenants and other owners cannot.' },
      { q: 'Does RunMyPG do police verification?', a: 'No. You submit the form as your local police require, then keep a copy or tick the item here.' },
      { q: 'Can I delete a document?', a: 'Yes. You can remove a file from the tenant’s document list when you no longer need to keep it.' },
    ],
    related: ['tenant-management', 'caretaker-login', 'move-out-notice', 'enquiry-tracker'],
    solution: '/tenant-management-software',
    blog: ['pg-tenant-verification-india', 'pg-tenant-documents-transfer-move-out'],
    tool: 'pg-admission-form-generator',
  },
  {
    slug: 'guest-short-stays',
    name: 'Guest and short stays',
    group: 'beds',
    title: 'PG Guest & Short-Stay Booking on Empty Beds',
    description:
      'Book empty PG beds by the night for parents, interns and exam visitors, with date conflict checks and stay status. Free on web and Android.',
    h1: 'Rent empty beds by the night, without double-booking',
    lead:
      'A visiting parent, an intern for ten days, a student in town for an exam. Record them as guest stays with their own dates and nightly rate, apart from your monthly tenants.',
    card: 'Nightly bookings on empty beds, checked for date clashes.',
    question: 'Can I take short-stay guests in my PG with RunMyPG?',
    answer:
      'Yes. Pick an empty bed, add the guest’s name, phone, dates and nightly rate, and RunMyPG stops you if that bed already has a booking on those dates.',
    preview: {
      title: 'Guest stay · Room 110, Bed B',
      rows: [
        { label: 'Dates', value: '12 to 15 Jan' },
        { label: 'Nightly rate', value: '₹800' },
        { label: 'Status', value: 'Checked in', tone: 'good' },
      ],
      foot: '3 nights',
    },
    problem: {
      heading: 'Short stays are easy money that is easy to lose',
      body: 'Guests come and go between monthly tenants, so they are usually kept in someone’s head. That is where the leaks begin.',
      points: [
        'The caretaker lets someone stay and mentions it a week later',
        'Two guests are promised the same bed for one weekend',
        'There is no name or phone number if something goes wrong',
        'Nobody knows whether the guest has left or is still upstairs',
      ],
    },
    capabilities: [
      { title: 'Only vacant beds offered', body: 'The form lists beds that are empty right now, so a guest is not placed on a monthly tenant’s bed.' },
      { title: 'Date clash check', body: 'If another guest booking overlaps on that bed, the new one is refused.' },
      { title: 'Clear stay status', body: 'Move each stay through booked, checked in, checked out or cancelled.' },
      { title: 'Caretaker can book', body: 'Your caretaker can record a guest at the gate, so walk-ins do not go unrecorded.' },
    ],
    steps: [
      { title: 'Open Guests', body: 'Choose the property first if you run more than one.' },
      { title: 'Enter the guest', body: 'Name, phone, bed, check-in date, check-out date and nightly rate.' },
      { title: 'Save the booking', body: 'Overlapping guest dates on that bed are blocked.' },
      { title: 'Update the status', body: 'Mark them checked in when they arrive and checked out when they go.' },
    ],
    example: {
      heading: 'Example: filling an 11-night gap',
      body: 'A bed is empty from the 20th and the next monthly tenant joins on the 1st. A student needs six nights for an entrance exam. At ₹700 a night, that is ₹4,200 from a bed that would have earned nothing.',
    },
    compare: [
      { task: 'Checking dates', manual: 'Ask around or check a wall calendar', runmypg: 'Overlap on the bed is blocked' },
      { task: 'Guest contact', manual: 'Often not taken', runmypg: 'Name and phone on the booking' },
      { task: 'Who is staying tonight', manual: 'Call the caretaker', runmypg: 'Checked-in status on the list' },
      { task: 'Nightly rate', manual: 'Agreed verbally', runmypg: 'Saved on each stay' },
    ],
    limit: 'This is a simple booking record. It does not take online bookings, connect to travel sites or collect payment, and guest income is not added to your rent reports.',
    faqs: [
      { q: 'Is this a hotel booking system?', a: 'No. It has no online booking page and no link to hotel sites. It is for owners who sometimes rent a spare bed by the night.' },
      { q: 'Do I need ID proof from short-stay guests?', a: 'Local rules differ and many areas expect it, so check with your police station. RunMyPG records the guest’s name and phone.' },
      { q: 'Can I set a different rate for each guest?', a: 'Yes. The nightly rate is entered on each booking.' },
      { q: 'Should I give a bed to guests or wait for a monthly tenant?', a: 'A monthly tenant is usually worth more. Use guest stays for gaps you know about, such as the days before a confirmed move-in.' },
    ],
    related: ['bed-occupancy-map', 'move-out-notice', 'caretaker-login', 'enquiry-tracker'],
    solution: '/hostel-management-software',
    blog: ['pg-short-stay-guest-booking-management', 'empty-pg-beds-nightly-stays'],
    tool: 'pg-profit-calculator',
  },
  {
    slug: 'bulk-import-export',
    name: 'Bulk tenant import and export',
    group: 'beds',
    title: 'Import PG Tenants from Excel (CSV) in Bulk',
    description:
      'Move your PG from Excel in one go. Fill a CSV template with tenants, rent and deposits, upload it, and export the tenant list whenever you want.',
    h1: 'Bring your Excel tenant list in, take it out anytime',
    lead:
      'Typing forty tenants one by one is the reason many owners never leave Excel. Fill one template, upload it on the web console, and each person lands on their bed.',
    card: 'Upload a CSV to add tenants, and export the list any time.',
    question: 'How do I import PG tenants from Excel?',
    answer:
      'Add your rooms and beds first, download the CSV template from Tools on the web console, fill one tenant per row and upload it. Each row is matched to an empty bed by its room and bed name.',
    preview: {
      title: 'tenant-import.csv',
      rows: [
        { label: '101 / A', value: 'Aarav · ₹8,500' },
        { label: '101 / B', value: 'Imran · ₹8,500' },
        { label: '102 / A', value: 'Joseph · ₹9,000' },
      ],
      foot: '3 tenants imported successfully',
    },
    problem: {
      heading: 'Why moving out of Excel feels risky',
      body: 'Your sheet has grown over years. Nobody wants to retype it, and nobody wants to lose it.',
      points: [
        'Retyping invites wrong phone numbers and wrong rents',
        'One shifted row puts two people on the same bed',
        'You worry about being locked in once the data is inside an app',
        'The move never happens because it needs a free weekend',
      ],
    },
    capabilities: [
      { title: 'A ready template', body: 'Columns for name, phone, room, bed, monthly rent, deposit and joining date, with a sample row to copy.' },
      { title: 'Beds are checked', body: 'A row is accepted only if that room and bed exist and the bed is empty. Two people cannot land on one bed.' },
      { title: 'It tells you where it stopped', body: 'If a bed is not found, the import stops and names the room and bed, so you know which row to fix.' },
      { title: 'Export whenever you like', body: 'Download your tenant list as a CSV that opens in Excel or Google Sheets.' },
    ],
    steps: [
      { title: 'Create rooms and beds', body: 'Names must match the file, so decide on “101” or “Room 101” and stay with it.' },
      { title: 'Download the template', body: 'Find it under Tools on the web console.' },
      { title: 'Fill one tenant per row', body: 'Write the joining date as YYYY-MM-DD, and avoid commas inside names and amounts.' },
      { title: 'Save as CSV and upload', body: 'A counter shows how many tenants have been added.' },
      { title: 'Check the bed map', body: 'Walk one floor and compare it with the screen.' },
    ],
    example: {
      heading: 'Example: a 48-bed PG in one evening',
      body: 'You add 16 triple-sharing rooms, then copy columns from your old sheet into the template. The upload stops on “Empty bed not found: 207 / D”, because room 207 has only beds A to C. You fix that row, remove the rows that already went in, and upload the rest.',
    },
    compare: [
      { task: 'Adding 40 tenants', manual: 'Type each one', runmypg: 'Upload one file' },
      { task: 'Two people on one bed', manual: 'Found at the next rent day', runmypg: 'Row refused at import' },
      { task: 'Getting data out', manual: 'Already in Excel', runmypg: 'Export to CSV any time' },
      { task: 'Joining dates and deposits', manual: 'Often left blank', runmypg: 'Columns in the template' },
    ],
    limit: 'Import adds current tenants. It does not bring in old bills or past payments, and it works on the web console, not in the Android app.',
    faqs: [
      { q: 'Can I upload an .xlsx file?', a: 'No, save it as CSV first. In Excel or Google Sheets, choose Save as or Download and pick CSV.' },
      { q: 'What if the import stops halfway?', a: 'Rows above the problem row are already added. Remove those, fix the row named in the message and upload the rest.' },
      { q: 'Can I import on my phone?', a: 'The Android app does not have import. Open the website on a laptop with the same login, and the tenants will appear in the app.' },
      { q: 'Am I locked in?', a: 'No. Export your tenant list and reports as CSV whenever you want.' },
    ],
    related: ['tenant-management', 'reports', 'bed-occupancy-map', 'multiple-properties'],
    solution: '/pg-management-software',
    blog: ['excel-to-pg-software-without-bulk-import', 'set-up-pg-on-runmypg-first-evening'],
    tool: 'pg-admission-form-generator',
  },
];
