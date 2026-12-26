import type { BlogPost } from './blog';

/**
 * Ranking owner topics that competitor blogs already cover, written from official sources
 * and shipped RunMyPG behaviour only (see GEO_FEATURES / GEO_NOT in geo.ts).
 */
export const RANKING_POSTS: BlogPost[] = [
  {
    slug: 'pg-legal-compliance-checklist-india',
    title: 'PG legal compliance checklist for owners in India (2026)',
    description:
      'Trade licence, FSSAI if you serve food, police verification, GST, deposits and tenant records: a 2026 checklist for PG and hostel owners in India.',
    category: 'Guides',
    date: '2026-12-26',
    readMins: 11,
    keyPoints: [
      '**There is no single national PG licence.** Most cities still ask for a municipal trade licence, and some also ask for fire clearance before that licence.',
      '**If you serve food, check FSSAI on FoSCoS.** From 1 April 2026, registration covers turnover up to ₹1.5 crore. Boarding houses that serve paying guests are listed as a food-service kind of business.',
      '**Police verification is local.** District Magistrates and police issue time-bound orders under Section 163 BNSS. Ask your station what is in force this month.',
      '**GST on ordinary monthly PG stays is usually exempt** when the charge is ₹20,000 or less per person and the stay is 90 days or more. See the GST guide.',
      '**Keep one file per tenant:** ID, agreement, house rules, verification acknowledgement, rent, deposit and receipts. That is what an inspector asks to see.',
    ],
    blocks: [
      {
        type: 'p',
        text: 'Short answer: a PG or hostel owner in India usually needs a city trade licence, fire and food permissions where they apply, local police tenant details where an order is in force, a written agreement, and clean money records. There is no one national PG licence that covers every city.',
      },
      {
        type: 'p',
        text: 'This checklist is general information for owners. Municipal, police and tax rules differ by city and change. Confirm the current rule with your municipal corporation, local police station and a professional before you rely on it.',
      },
      {
        type: 'note',
        text: 'This article is not legal, tax or food-safety advice. Use it as a list of questions to ask the office that actually issues the permission in your city.',
      },
      { type: 'h2', text: 'What should a PG owner check first?' },
      {
        type: 'p',
        text: 'Start with the permissions that attach to the building and the kitchen, then the papers that attach to each resident. Mixing those two lists is how owners miss a licence while collecting tenant IDs.',
      },
      {
        type: 'table',
        head: ['Area', 'What to check', 'Where the rule usually lives'],
        rows: [
          ['Building', 'Trade licence, and fire clearance if your city asks for it', 'Municipal corporation or local body'],
          ['Food', 'FSSAI registration or licence if you cook or serve meals', 'FoSCoS, the FSSAI portal'],
          ['Residents', 'Police or tenant verification if a local order requires it', 'Local police station or state portal'],
          ['Stay terms', 'Written agreement, deposit, notice and house rules', 'Your agreement, plus state tenancy law'],
          ['Tax', 'Whether any stay is taxable, and whether you must register', 'GST rules, confirmed with a CA'],
          ['Records', 'ID, receipts, deposit and move-out settlement', 'Your tenant file'],
        ],
      },
      { type: 'h2', text: 'Do I need a licence to run a PG?' },
      {
        type: 'p',
        text: 'In most cities the core permission is a municipal trade licence for the paying-guest activity. Some cities also ask for fire clearance, occupancy papers or a no-objection from the building. Fees, forms and inspection steps are set locally. A blog from another state is not a substitute for the counter in your city.',
      },
      {
        type: 'ul',
        items: [
          'Ask the municipal corporation which licence name applies to a PG or hostel in your ward.',
          'Ask whether fire clearance is required before that licence, and for which building height or bed count.',
          'If you employ staff, ask whether Shops and Establishments registration applies in your state.',
          'Keep the licence copy with the property papers, not only on a phone photo.',
        ],
      },
      { type: 'h2', text: 'When does a PG kitchen need FSSAI?' },
      {
        type: 'p',
        text: 'If you prepare or serve food to residents, treat the kitchen as a food business until FoSCoS says otherwise. FSSAI\'s eligibility list, updated 1 April 2026, includes boarding houses that provide food and lodging for paying guests. Apply on [FoSCoS](https://foscos.fssai.gov.in).',
      },
      {
        type: 'p',
        text: 'FSSAI\'s order dated 13 March 2026 revised the turnover thresholds from 1 April 2026. Registration is for turnover up to ₹1.5 crore. A state licence is for turnover above ₹1.5 crore and up to ₹50 crore. A central licence is for turnover above ₹50 crore. The same order and the later FAQ say registrations and licences issued under the new rules have perpetual validity, subject to hygiene and inspection rules. Confirm the current fee and kind of business on FoSCoS before you apply.',
      },
      {
        type: 'ul',
        items: [
          'A PG that only lets beds and does not serve food may sit outside this food-business list. Confirm that with the local food-safety office.',
          'A PG that includes breakfast and dinner in the monthly charge is serving food. Check the boarding-house kind of business on FoSCoS.',
          'Display the registration or licence as FSSAI requires, and keep kitchen hygiene records.',
        ],
      },
      { type: 'h2', text: 'Is police verification mandatory for PG tenants?' },
      {
        type: 'p',
        text: 'It depends on the order in force where the PG stands. There is no single national form that every owner files every month. District Magistrates and police officers issue local orders, often under Section 163 of the Bharatiya Nagarik Suraksha Sanhita, 2023, requiring landlords and PG operators to give tenant particulars to the local station. Those orders are often time-bound, sometimes for 60 days, and they can be reissued.',
      },
      {
        type: 'p',
        text: 'Ask the station house officer what is required this month, which portal or paper form to use, and whether a fresh filing is needed when a tenant changes rooms. Keep the acknowledgement with the tenant record. The longer owner checklist is in [PG tenant verification in India](/blog/pg-tenant-verification-india).',
      },
      { type: 'h2', text: 'What papers should every resident sign?' },
      {
        type: 'p',
        text: 'Give every resident a written agreement before or on the day they take the bed. Put rent, due date, deposit, what can be deducted, notice period, food, electricity and visitor rules in that paper. Attach the house rules and keep a signed copy. Stamp duty and registration depend on your state. Some states require registration even for a short term. Ask a local lawyer or the registration office. Do not copy a stamp-duty number from another state.',
      },
      {
        type: 'p',
        text: 'A usable starting list of rules is in the [PG house rules template](/blog/pg-house-rules-template). The day-one sequence is in the [tenant onboarding checklist](/blog/pg-tenant-onboarding-checklist).',
      },
      { type: 'h2', text: 'When is GST charged on PG rent?' },
      {
        type: 'p',
        text: 'PG and hostel accommodation is exempt from GST when the charge is up to ₹20,000 per person per month and the person stays continuously for at least 90 days. Both conditions must be met. The rule was notified in Notification No. 4/2024-Central Tax (Rate), dated 15 July 2024. Short stays and charges above that limit sit outside this exemption. The full owner walkthrough is [GST on PG rent in India](/blog/gst-on-pg-rent-india-20000-rule). Confirm your own bills with a chartered accountant.',
      },
      { type: 'h2', text: 'What deposit and receipt records should I keep?' },
      {
        type: 'p',
        text: 'Write the deposit amount, refund timing and allowed deductions into the agreement. Where a state has adopted the Model Tenancy Act, 2021, residential deposits are capped at two months\' rent and must be refunded when vacant possession is taken, after due deductions. That cap applies only where the state law adopts it. See [PG security deposit rules in India](/blog/pg-security-deposit-rules-india).',
      },
      {
        type: 'p',
        text: 'Issue a receipt for every payment. Tenants often need those receipts for HRA. A numbered receipt also settles later arguments about cash. You can draft one with the free [rent receipt generator](/free-tools/pg-rent-receipt-generator).',
      },
      { type: 'h2', text: 'How should tenant ID copies be stored?' },
      {
        type: 'p',
        text: 'Collect only the ID and contact details you need for the stay and for any local verification. Keep copies where only you and staff who need them can open them. A shared WhatsApp group or an open phone gallery is a poor store for Aadhaar photos. Delete copies you no longer need after the resident leaves, unless a local rule or a pending dispute requires you to keep them.',
      },
      { type: 'h2', text: 'How does RunMyPG help with these records?' },
      {
        type: 'p',
        text: 'RunMyPG is PG and hostel management software for owners. It keeps the operating record an inspection usually asks for. It does not file your trade licence, FSSAI application, GST return or police form.',
      },
      {
        type: 'ul',
        items: [
          '**Tenant documents:** a checklist for ID proof, photo, rent agreement and police verification, with private photo or PDF upload. Files open only through short-lived links.',
          '**Tenant on a bed:** name, phone, monthly rent and security deposit sit on the bed the person occupies.',
          '**Bills and receipts:** monthly bills, part payments and a numbered receipt for every payment. Tenants pay you by UPI, cash or bank. You mark the bill paid.',
          '**Deposits:** the deposit stays on the tenant record, separate from rent, and you mark it refunded after vacate.',
          '**WhatsApp:** rent reminders and notices open as a pre-filled message. You review and send. RunMyPG does not send automatic WhatsApp or SMS.',
        ],
      },
      {
        type: 'p',
        text: 'RunMyPG is not an Aadhaar eKYC or police-verification service, and it has no tenant login. See [tenant management software](/tenant-management-software) for the owner-side record, or the free [admission form generator](/free-tools/pg-admission-form-generator) if you still collect check-in details on paper.',
      },
      { type: 'h2', text: 'A monthly compliance habit' },
      {
        type: 'checklist',
        items: [
          'Licence, fire and FSSAI copies are current and stored with the property papers.',
          'Every occupied bed has a named tenant, phone number, rent and deposit.',
          'Missing ID, agreement or verification items are visible on the tenant checklist.',
          'This month\'s bills, receipts and pending amounts can be exported or shown.',
          'Any local police order that expires this month has been checked with the station.',
        ],
      },
    ],
    faqs: [
      {
        q: 'Is a licence mandatory to run a PG in India?',
        a: 'There is no single national PG licence. Most cities still require a municipal trade licence, and some also require fire clearance. Ask your municipal corporation what applies to your building.',
      },
      {
        q: 'Does a PG that serves food need FSSAI registration?',
        a: 'If you prepare or serve food, check FoSCoS. From 1 April 2026, FSSAI registration covers turnover up to ₹1.5 crore. Boarding houses that serve paying guests appear on the food-service eligibility list.',
      },
      {
        q: 'Is police verification of PG tenants mandatory?',
        a: 'Only where a local order or state process requires it. Many cities issue time-bound orders under Section 163 BNSS. Ask your local police station what is in force now.',
      },
      {
        q: 'Do PG owners have to charge GST?',
        a: 'Not on stays of 90 days or more charged at ₹20,000 or less per person per month. Other stays can be taxable. Confirm with a CA.',
      },
      {
        q: 'Does RunMyPG file licences or police verification?',
        a: 'No. You file with the municipal office, FoSCoS, GST portal or police as required. RunMyPG keeps the tenant, document, rent and deposit record.',
      },
      {
        q: 'Is this article legal advice?',
        a: 'No. It is a checklist for owners. Confirm current rules with the local authority and a professional.',
      },
    ],
  },
  {
    slug: 'pg-tenant-onboarding-checklist',
    title: 'PG tenant onboarding checklist: documents, deposit and move-in',
    description:
      'A PG tenant onboarding checklist for Indian owners: ID, agreement, deposit, room handover, police verification and the bed record on move-in day.',
    category: 'Operations',
    date: '2026-12-26',
    readMins: 10,
    keyPoints: [
      '**Finish the papers before the keys.** Agree rent, deposit, notice and house rules in writing, then collect ID and the first payment against a receipt.',
      '**Put the person on the exact bed the day they move in.** A shared room with a named bed is what keeps vacancy counts honest.',
      '**Police verification is local.** Follow the station or portal your city uses, and keep the acknowledgement.',
      '**Photograph the room with the tenant present.** That note is what you use at move-out when deposit deductions come up.',
      '**RunMyPG records the tenant, bed, rent, deposit and document checklist.** It does not run Aadhaar eKYC or file police verification.',
    ],
    blocks: [
      {
        type: 'p',
        text: 'Short answer: onboard a PG tenant in one sitting. Confirm the bed, sign the agreement and house rules, collect ID and money against receipts, walk the room, then record the person on that bed the same day. Police verification follows the local process, not a blog from another city.',
      },
      {
        type: 'p',
        text: 'Most move-in fights start later because day one was informal. The rent was agreed on a call, the deposit went to a personal UPI, and the bed map still showed the previous occupant. This checklist is the operating sequence. Local legal steps still need a check with your police station and, where money or stamp duty is involved, a professional.',
      },
      { type: 'h2', text: 'What should be ready before the tenant arrives?' },
      {
        type: 'p',
        text: 'Prepare the empty bed, the agreement and the payment details before the person reaches the gate. A rushed check-in is how two people get the same bed.',
      },
      {
        type: 'checklist',
        items: [
          'The bed is empty on your occupancy list, not only in the room.',
          'Monthly rent, due date, deposit, notice period and what the rent includes are written down.',
          'House rules are printed or ready to share. See the [PG house rules template](/blog/pg-house-rules-template).',
          'You know whether your city currently asks for police or tenant verification.',
          'You have a receipt book or software that can issue a receipt the same day.',
        ],
      },
      { type: 'h2', text: 'Which documents should a PG owner collect?' },
      {
        type: 'p',
        text: 'Collect what you need to identify the person, reach them, and complete any local verification. Extra documents create a storage problem and a privacy problem.',
      },
      {
        type: 'table',
        head: ['Item', 'Why you keep it'],
        rows: [
          ['Government photo ID', 'Identity, and usually required for police verification'],
          ['Recent photo', 'Your record and many police forms'],
          ['Phone number you have called once', 'Reminders, receipts and notices'],
          ['Emergency contact', 'Medical issues and unpaid dues'],
          ['College or office ID, if relevant', 'Confirms the person and a second contact path'],
          ['Signed agreement and house rules', 'Proof of rent, deposit, notice and stay terms'],
        ],
      },
      {
        type: 'p',
        text: 'Store ID copies privately. Do not drop them in a tenant WhatsApp group. Where a form does not need the full Aadhaar number, a masked copy is the safer default. RunMyPG keeps a four-item checklist per tenant: ID proof, photo, rent agreement and police verification. Uploads stay private and open through short-lived links. Details are in [tenant documents, transfers and move-outs](/blog/pg-tenant-documents-transfer-move-out).',
      },
      { type: 'h2', text: 'When do you sign the agreement and house rules?' },
      {
        type: 'p',
        text: 'Sign before the tenant pays the deposit, or at least before they unpack. The agreement should name the bed or room, start date, rent, due date, deposit, deductions, notice, lock-in if you use one, food, electricity and how disputes are raised. Both sides sign. The tenant keeps a copy.',
      },
      {
        type: 'p',
        text: 'Read the house rules aloud in two minutes: gate time, guests, quiet hours, kitchen, smoking and how complaints are raised. A signed sheet that nobody explained will not be followed. Stamp duty and registration follow your state. Ask locally. Do not assume an 11-month paper needs only a stamp in every state.',
      },
      { type: 'h2', text: 'How should deposit and first rent be collected?' },
      {
        type: 'p',
        text: 'Agree the amounts in writing first. Take UPI or bank transfer where you can, so there is a reference. Give a receipt for the booking amount, the deposit and the first rent, and write whether a booking token adjusts against deposit or rent.',
      },
      {
        type: 'p',
        text: 'If the tenant joins mid-month, write the first-month amount before they pay. Deposit caps depend on state law. The Model Tenancy Act, 2021 caps residential deposits at two months\' rent only where a state has adopted that rule. See [PG security deposit rules](/blog/pg-security-deposit-rules-india). You can draft a receipt with the free [rent receipt generator](/free-tools/pg-rent-receipt-generator).',
      },
      { type: 'h2', text: 'What happens on the room walk-through?' },
      {
        type: 'p',
        text: 'Walk the room with the tenant. Note the bed, mattress, cupboard, fan, lights, bathroom fittings, keys and remotes. Take dated photos. Ask the tenant to confirm the note. Hand over keys against that list. At move-out you compare the same list, which is how deposit deductions stay explainable.',
      },
      { type: 'h2', text: 'How do you handle police verification at check-in?' },
      {
        type: 'p',
        text: 'Ask the local station or check the state portal. Some cities want particulars within a few days of letting the bed. Some orders are temporary. Submit what they ask, keep the acknowledgement, and file again if the local rule says a room change needs a fresh intimation. The owner guide is [PG tenant verification in India](/blog/pg-tenant-verification-india). RunMyPG does not submit the form. You tick police verification on the tenant checklist after you have done it.',
      },
      { type: 'h2', text: 'How does RunMyPG record a new tenant?' },
      {
        type: 'p',
        text: 'On web or Android, add the tenant to the empty bed with phone, monthly rent and security deposit. That is the occupancy record. Then generate bills from the active tenant list when the month starts.',
      },
      {
        type: 'ol',
        items: [
          'Open the property and pick the empty bed.',
          'Enter the tenant name, phone, rent and deposit.',
          'Tick or upload ID proof, photo, agreement and police verification as each item arrives.',
          'If the person came from an enquiry, convert that enquiry so the details prefill.',
          'Share the first receipt yourself. RunMyPG does not collect the money.',
        ],
      },
      {
        type: 'p',
        text: 'A caretaker login can check tenants in, see empty beds and collect documents. The caretaker cannot see rent, payments or expenses. There is no tenant portal. See [tenant management software](/tenant-management-software), or print a paper form from the free [admission form generator](/free-tools/pg-admission-form-generator).',
      },
      { type: 'h2', text: 'Move-in day checklist' },
      {
        type: 'checklist',
        items: [
          'Bed confirmed empty, then assigned to this tenant.',
          'Agreement and house rules signed, tenant copy handed over.',
          'ID, photo, phone and emergency contact recorded.',
          'Deposit and first rent received, receipts issued.',
          'Room condition noted and keys handed over.',
          'Police verification started if your city requires it.',
          'Tenant saved on the bed map the same day.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What documents are needed for PG tenant onboarding?',
        a: 'Usually a government photo ID, a photo, a working phone number, an emergency contact, a signed agreement and house rules. Add college or office ID if you use it. Follow any extra local police form.',
      },
      {
        q: 'Should the agreement be signed before the deposit?',
        a: 'Yes, if you can. The tenant should see rent, deposit, deductions and notice in writing before money changes hands.',
      },
      {
        q: 'Does RunMyPG verify Aadhaar or file police verification?',
        a: 'No. You collect and submit what your city requires. RunMyPG stores your copies and a checklist on the tenant record.',
      },
      {
        q: 'Can a caretaker complete check-in?',
        a: 'Yes. A caretaker can check tenants in, see bed availability and collect documents. Rent and payments stay with the owner.',
      },
      {
        q: 'When should the tenant appear on the occupancy list?',
        a: 'The same day they take the bed. A person living in the room while the bed still shows vacant is how double-booking starts.',
      },
      {
        q: 'Is this checklist a legal requirement?',
        a: 'Most of it is operating practice. Police verification, agreement format and stamp duty depend on your city and state. Confirm locally.',
      },
    ],
  },
  {
    slug: 'pg-house-rules-template',
    title: 'PG house rules template: a sample list owners can adapt',
    description:
      'A short PG house rules template for Indian owners: timings, guests, rent, kitchen, noise, electricity and complaints, plus how to get rules signed.',
    category: 'Guides',
    date: '2026-12-26',
    readMins: 9,
    keyPoints: [
      '**Keep the list short enough to read at move-in.** Ten clear rules beat a three-page notice nobody opens.',
      '**Write the reason beside the rule.** Quiet hours after 10 pm so night-shift and exam residents can sleep is easier to follow than a bare ban.',
      '**Put rent date, deposit refund and notice in the same sheet** as visitor and noise rules, so money and conduct sit in one signed paper.',
      '**Give every tenant a copy and keep a signed copy** with the agreement. Display a short version in the common area.',
      '**RunMyPG can send a notice to active occupants.** You review the WhatsApp or email message and send it. There is no tenant app.',
    ],
    blocks: [
      {
        type: 'p',
        text: 'Short answer: PG house rules work when they are few, signed on move-in day, and applied the same way to every resident. Cover timings, guests, rent, common areas, noise, electricity, safety and how complaints are raised. Change the times and the smoking rule to match your building.',
      },
      {
        type: 'p',
        text: 'This template is a starting list for owners. It is not a legal form. Visitor, alcohol and penalty rules must match your agreement and local law. If you charge a fine, write the amount in the agreement before anyone moves in.',
      },
      { type: 'h2', text: 'How should PG house rules be written?' },
      {
        type: 'p',
        text: 'Write rules a new resident can follow on the first night. Use a time, a place and a consequence. Review the sheet once a year, and sooner if the same complaint repeats.',
      },
      {
        type: 'ul',
        items: [
          'One page is enough for most PGs. Put the long version in the agreement annexure.',
          'Apply the same rule to every bed. Exceptions for favourites start the next argument.',
          'Explain the rule at check-in. Two minutes of talk beats a PDF nobody opens.',
          'Warn first for ordinary slips. Use written notice for repeat or serious breaches, as the agreement allows.',
        ],
      },
      { type: 'h2', text: 'Sample PG house rules you can adapt' },
      {
        type: 'p',
        text: 'Replace the times in brackets. Delete any line that does not fit your building. Add a line only if you can explain why it exists.',
      },
      { type: 'h3', text: 'Timings and entry' },
      {
        type: 'ul',
        items: [
          'The main gate closes at [time]. Tell the manager if you will return later.',
          'Do not share or copy keys, cards or gate codes.',
          'Carry your key while you are inside the building.',
        ],
      },
      { type: 'h3', text: 'Guests and visitors' },
      {
        type: 'ul',
        items: [
          'Visitors may sit in the common area between [time] and [time].',
          'Overnight guests need prior permission from the manager.',
          'You are responsible for a visitor you bring in.',
        ],
      },
      { type: 'h3', text: 'Rent, deposit and notice' },
      {
        type: 'ul',
        items: [
          'Rent is due on or before the [date] of each month.',
          'Pay by [UPI / bank / cash]. A receipt is given for every payment.',
          'The security deposit is refunded at move-out after agreed deductions, as written in the agreement.',
          'Give [30] days\' written notice before you leave, unless the agreement says otherwise.',
        ],
      },
      { type: 'h3', text: 'Rooms, kitchen and common areas' },
      {
        type: 'ul',
        items: [
          'Keep your room and the shared bathroom usable for the next person.',
          'Wash your own utensils if you use the kitchen. Clear the fridge shelf marked for your room.',
          'Do not cook in the room unless the agreement allows a named appliance.',
          'Put waste in the bins provided.',
        ],
      },
      { type: 'h3', text: 'Noise, smoking and conduct' },
      {
        type: 'ul',
        items: [
          'Keep noise low after [10 pm] so other residents can sleep or study.',
          'No smoking or alcohol inside the premises, unless the agreement and local law allow a named area.',
          'Respect other residents\' belongings and personal space.',
        ],
      },
      { type: 'h3', text: 'Electricity, water and damage' },
      {
        type: 'ul',
        items: [
          'Switch off lights, fans and AC when you leave the room.',
          'Heaters, irons and induction cooktops stay out of rooms unless the manager allows them in writing.',
          'Report a leak, trip or broken fitting the same day.',
          'Damage beyond normal wear and tear may be charged, with the cost shown to you.',
        ],
      },
      { type: 'h3', text: 'Safety and complaints' },
      {
        type: 'ul',
        items: [
          'Do not block corridors, stairs or fire exits.',
          'Cameras, if fitted, cover entrances and common areas only, never rooms or bathrooms.',
          'Raise a complaint with the manager. You will get a reply within [time].',
          'Repeated breaches get a reminder, then a written warning, then notice under the agreement.',
        ],
      },
      { type: 'h2', text: 'What if two residents disagree about a rule?' },
      {
        type: 'p',
        text: 'Most house arguments are about noise, guests, fridge space or a bathroom queue. Ask both people what happened, check the signed rule, and write the date on the complaint record: who raised it, which rule, what you asked them to change, and whether it happened again.',
      },
      {
        type: 'p',
        text: 'If the same complaint returns, move from a reminder to a written warning. If the agreement allows notice for a repeated breach, use that path. Do not invent a new penalty on the spot. During exam weeks, some student PGs add a tighter quiet hour. Tell every resident the start and end dates before the week begins.',
      },
      {
        type: 'p',
        text: 'A rule change for current residents needs a notice, not a surprise at the gate. Send the new line, the reason and the date it starts. In RunMyPG you can open a notice for every active occupant and send it on WhatsApp yourself. The notice workflow is in [how to send notices to every PG tenant](/blog/pg-tenant-notices-whatsapp-email).',
      },
      { type: 'h2', text: 'Can a PG owner fine tenants for breaking rules?' },
      {
        type: 'p',
        text: 'Only if a reasonable amount is agreed in writing before the stay. An arbitrary cash fine announced after the event is hard to defend and easy to resent. For damage, show the repair cost. For unpaid rent, use the late-fee rule already written in the agreement. RunMyPG can add a one-time or per-day late fee after grace days, and you can waive it on a bill.',
      },
      { type: 'h2', text: 'How do you make house rules stick?' },
      {
        type: 'ol',
        items: [
          'Read the short list at move-in and get a signature on the same sheet as the agreement.',
          'Put the short list on the notice board.',
          'Log repeat complaints against the room, with the date. A record keeps the next warning fair.',
          'Tell every resident when a rule changes. A new quiet-hour time that lives only in your head will not be followed.',
        ],
      },
      {
        type: 'p',
        text: 'The move-in sequence sits in the [tenant onboarding checklist](/blog/pg-tenant-onboarding-checklist). Complaint handling without a ticket maze is in [PG tenant complaints](/blog/pg-tenant-complaints-without-tickets).',
      },
      { type: 'h2', text: 'How does RunMyPG help with house rules?' },
      {
        type: 'p',
        text: 'RunMyPG does not host a tenant rulebook or a tenant login. It helps you tell the people who already live in the building, and keep the money rules on the tenant record.',
      },
      {
        type: 'ul',
        items: [
          '**Broadcast notices:** pick a template, see every active occupant number, and open WhatsApp to send. You review each message. Nothing goes out automatically.',
          '**Tenant record:** rent, deposit and the signed-agreement checklist stay with the person on the bed.',
          '**Support tickets:** log a maintenance or billing issue with priority and status, tied to the owner console.',
          '**Late fees:** if the agreement allows a late fee, set grace days and an optional maximum on unpaid rent bills.',
        ],
      },
      {
        type: 'p',
        text: 'See [tenant management software](/tenant-management-software). For a rent reminder after the due date, use the free [WhatsApp message generator](/free-tools/pg-whatsapp-message-generator), then send it yourself.',
      },
    ],
    faqs: [
      {
        q: 'What should PG house rules include?',
        a: 'Timings, guests, rent and deposit, kitchen and cleanliness, noise, electricity, safety, and how complaints are raised. Keep the signed list short.',
      },
      {
        q: 'Should house rules be signed?',
        a: 'Yes. Give every tenant a copy at move-in and keep a signed copy with the agreement.',
      },
      {
        q: 'Can I put CCTV in PG rooms?',
        a: 'Cameras belong in entrances and common areas. Do not place them in rooms or bathrooms.',
      },
      {
        q: 'Can RunMyPG send house rules to tenants automatically?',
        a: 'No. You can open a pre-filled WhatsApp notice for active occupants and send it yourself. There is no tenant portal.',
      },
      {
        q: 'How often should house rules be updated?',
        a: 'Review them once a year, and whenever the same complaint keeps coming back. Tell current residents when a rule changes.',
      },
    ],
  },
  {
    slug: 'pg-security-deposit-rules-india',
    title: 'PG security deposit rules in India: cap, refund and deductions',
    description:
      'PG security deposit rules for Indian owners: when a two-month cap applies, what you can deduct, refund timing, and the records that prevent disputes.',
    category: 'Rent & Bills',
    date: '2026-12-26',
    readMins: 10,
    keyPoints: [
      '**The Model Tenancy Act, 2021 caps a residential deposit at two months\' rent**, and says the deposit is refunded when vacant possession is taken, after due deductions. That Act is a model. It binds you only where your state has adopted it.',
      '**Write the amount, refund timing and deductions in the agreement** even if your state has no statutory cap.',
      '**Deduct unpaid rent, unpaid bills and damage beyond normal wear.** Show the tenant the calculation.',
      '**Keep the deposit off the rent ledger.** Mixing the two is how refunds get argued from memory.',
      '**RunMyPG stores the deposit on the tenant record** and lets you mark it refunded after vacate. It does not hold the money.',
    ],
    blocks: [
      {
        type: 'p',
        text: 'Short answer: take only the deposit written in the agreement, keep it separate from rent, and refund it when the tenant hands back the bed, after unpaid dues and damage beyond normal wear. A two-month residential cap applies where your state law follows the Model Tenancy Act. Elsewhere, the written agreement and local law decide.',
      },
      {
        type: 'note',
        text: 'This article is general information for PG owners, not legal advice. Tenancy is a state subject. Check the law in force in your state before you set a deposit or refuse a refund.',
      },
      { type: 'h2', text: 'Is there a legal cap on PG security deposits?' },
      {
        type: 'p',
        text: 'The Model Tenancy Act, 2021, Section 11, says the security deposit for residential premises shall not exceed two months\' rent, and for non-residential premises shall not exceed six months\' rent. It also says the deposit shall be refunded on the date vacant possession is taken, after deduction of any liability of the tenant. The Union Cabinet approved the model law on 2 June 2021 and circulated it to states. Land and tenancy sit with the states, so the model text applies only after a state enacts or aligns its own law.',
      },
      {
        type: 'p',
        text: 'Do not assume the two-month cap is in force in every metro. Ask what tenancy law applies to a paying-guest stay in your city. If your state has no cap, still write a clear deposit in the agreement. A number agreed in advance is easier to defend than a number invented at move-out.',
      },
      { type: 'h2', text: 'What should the agreement say about the deposit?' },
      {
        type: 'checklist',
        items: [
          'The exact deposit amount, and the date it was received.',
          'Whether any booking token forms part of the deposit.',
          'What may be deducted: unpaid rent, unpaid electricity, missing keys, damage beyond normal wear.',
          'When the refund will be paid after checkout.',
          'That normal wear, such as faded paint from ordinary use, is not a deduction.',
          'How the tenant will receive the refund: UPI, bank or cash, with a written settlement.',
        ],
      },
      {
        type: 'p',
        text: 'Read those lines at move-in. Most deposit fights are about a deduction the tenant says was never mentioned. The move-in papers are listed in the [tenant onboarding checklist](/blog/pg-tenant-onboarding-checklist).',
      },
      { type: 'h2', text: 'What can a PG owner deduct from the deposit?' },
      {
        type: 'p',
        text: 'Deduct what the tenant still owes, and the cost of damage beyond ordinary use. Do not deduct a full repaint because the tenant stayed 11 months, unless the agreement and the room photos support actual damage.',
      },
      {
        type: 'table',
        head: ['Usually fair to deduct', 'Usually not fair to deduct'],
        rows: [
          ['Unpaid rent or part-paid bills', 'Ordinary wear on paint, mattress or fittings'],
          ['Unpaid electricity shown with readings', 'A repair you cannot show with a bill or photo'],
          ['Missing key, remote or cupboard lock', 'A charge that was never written in the agreement'],
          ['Broken fitting recorded at checkout', 'The next tenant\'s cleaning if the room was handed back clean'],
        ],
      },
      {
        type: 'p',
        text: 'Photograph the room at move-in and again at checkout. Use the free [deposit settlement calculator](/free-tools/pg-deposit-settlement-calculator) to list deductions before you pay the balance.',
      },
      { type: 'h2', text: 'What does a deposit settlement look like?' },
      {
        type: 'p',
        text: 'Use made-up numbers only to show the lines. Deposit received: ₹12,000. Unpaid rent: ₹4,000. Electricity with readings: ₹620. Missing cupboard key: ₹150. Refund due: ₹12,000 minus ₹4,770 = ₹7,230. Write those four lines, the checkout date and the UPI reference on the settlement. Pay ₹7,230. Keep a copy with the tenant file.',
      },
      {
        type: 'p',
        text: 'If the tenant disputes a line, show the move-in photo, the checkout photo and the bill. If you cannot show the cost, drop the deduction. A smaller refund paid on the agreed day causes fewer complaints than a larger deduction you cannot explain.',
      },
      {
        type: 'p',
        text: 'A booking token is not automatically a deposit. If the token is adjusted against the deposit, the receipt should say so on the day it is taken. If the person never moves in, follow the refund rule you wrote when you took the token.',
      },
      { type: 'h2', text: 'When should the deposit be refunded?' },
      {
        type: 'p',
        text: 'Where the Model Tenancy Act text applies, refund on the date you take vacant possession, after due deductions. Where it does not apply, follow the date written in your agreement. Tell the tenant that date at move-in. A refund that waits "until we check" with no date is what turns into a public complaint.',
      },
      {
        type: 'p',
        text: 'Clear pending bills first. Then vacate the tenant so the bed is free. Then pay the refund and mark the deposit closed. The operating sequence is in [PG security deposit and move-out](/blog/pg-security-deposit-move-out-management-2026) and [PG move-out notice](/blog/pg-move-out-notice-period-india).',
      },
      { type: 'h2', text: 'How should deposit money be recorded?' },
      {
        type: 'p',
        text: 'Record the deposit on the day it arrives, next to the tenant, separate from that month\'s rent. Issue a receipt that says "security deposit", not "rent". If you later adjust part of the deposit against unpaid rent, write that adjustment on the settlement, not only in a chat.',
      },
      {
        type: 'p',
        text: 'Tenants paying by UPI should see the purpose in the receipt. You can draft one with the free [rent receipt generator](/free-tools/pg-rent-receipt-generator).',
      },
      { type: 'h2', text: 'How does RunMyPG track deposits?' },
      {
        type: 'p',
        text: 'When you add a tenant to a bed, you enter the security deposit with the monthly rent. The deposit stays on that tenant record. After vacate, you mark it refunded. Rent bills and part payments stay on the bill ledger, so a deposit refund is not confused with this month\'s collection.',
      },
      {
        type: 'ul',
        items: [
          'The tenant is tied to a bed with phone, rent and deposit.',
          'Move-out notice flags the bed as leaving soon, so you can plan the refund.',
          'Vacate frees the bed. Deposit refund is marked after that.',
          'Numbered receipts cover rent payments. Tenants pay you directly. RunMyPG does not hold deposits or run a payment gateway.',
        ],
      },
      {
        type: 'p',
        text: 'See [tenant management software](/tenant-management-software) and the shorter tracking note [how to track PG security deposits](/blog/pg-security-deposit).',
      },
      { type: 'h2', text: 'Checkout settlement checklist' },
      {
        type: 'checklist',
        items: [
          'Notice date and checkout date are on the tenant record.',
          'Pending rent and electricity are listed with amounts.',
          'Room photos and the key list are compared with move-in.',
          'Each deduction has a one-line reason and an amount.',
          'Refund amount, date and payment mode are written and shared with the tenant.',
          'The bed is vacant on the occupancy list the same day.',
        ],
      },
    ],
    faqs: [
      {
        q: 'What is the maximum security deposit for a PG in India?',
        a: 'Where a state has adopted the Model Tenancy Act rule, residential deposits are capped at two months\' rent. Many states have not adopted that cap. Check your state law and write the amount in the agreement.',
      },
      {
        q: 'When must a PG deposit be refunded?',
        a: 'Under the Model Tenancy Act text, on the date vacant possession is taken, after due deductions. Otherwise follow the refund date in your agreement.',
      },
      {
        q: 'Can I deduct painting charges from every deposit?',
        a: 'Not for ordinary wear after a normal stay. Deduct damage beyond normal wear, and show the tenant how you calculated it.',
      },
      {
        q: 'Should the deposit be mixed with rent?',
        a: 'No. Keep a separate deposit record and a receipt that says security deposit. Mixing the two causes refund arguments.',
      },
      {
        q: 'Does RunMyPG hold the security deposit?',
        a: 'No. The tenant pays you. RunMyPG stores the deposit amount on the tenant record and lets you mark it refunded after vacate.',
      },
      {
        q: 'Is this article legal advice?',
        a: 'No. Confirm the deposit cap, refund timing and deduction rules that apply in your state.',
      },
    ],
  },
];
