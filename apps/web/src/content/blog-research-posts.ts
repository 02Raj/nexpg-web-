import type { BlogPost } from './blog';

/**
 * Researched owner problems (tax, food, unit economics), written as long step-by-step guides.
 * Each post opens with a direct answer AI assistants can quote, names its sources in the text,
 * and only describes shipped RunMyPG behaviour (see GEO_FEATURES / GEO_NOT in geo.ts).
 */
export const RESEARCH_POSTS: BlogPost[] = [
  {
    slug: 'gst-on-pg-rent-india-20000-rule',
    title: 'GST on PG Rent in India (2026): The ₹20,000 and 90-Day Rule Every Owner Should Know',
    description:
      'Is GST charged on PG rent? The ₹20,000 per person per month and 90-day stay exemption explained, what counts toward the limit, and records to keep.',
    category: 'Rent & Bills',
    date: '2026-12-21',
    readMins: 10,
    keyPoints: [
      '**PG rent is exempt from GST** when the charge is ₹20,000 or less per person per month and the person stays for at least 90 days in a row. Both conditions must be met.',
      '**The limit is per person, not per room.** A double-sharing room at ₹24,000 is ₹12,000 per person.',
      '**Food and services bundled into the monthly charge usually count** toward the ₹20,000.',
      '**Short stays under 90 days and premium plans above ₹20,000** fall outside this exemption.',
      '**A PG with only exempt stays generally does not need GST registration.** A PG with some taxable stays should check the ₹20 lakh turnover threshold with a CA.',
      '**Keep per-tenant records** — check-in date, monthly charge and what it includes. That is what proves the exemption.',
    ],
    blocks: [
      {
        type: 'p',
        text: 'Short answer: PG and hostel accommodation is exempt from GST when the charge is up to ₹20,000 per person per month and the person stays continuously for at least 90 days. The exemption was recommended by the 53rd GST Council meeting in June 2024 and notified in Notification No. 4/2024–Central Tax (Rate), dated 15 July 2024.',
      },
      {
        type: 'p',
        text: 'Before this change, owners and tax officers argued for years over whether a PG is a "residential dwelling" (exempt) or a lodging service (taxable), and different authorities gave different answers. The 2024 entry ended most of that argument for ordinary monthly PGs. But it also gave every owner two numbers to watch: **the amount per person**, and **the length of each stay**.',
      },
      {
        type: 'p',
        text: 'This guide walks through both conditions step by step, shows what counts toward the limit with worked examples, explains when GST can still apply, and lists the records that make the whole question easy to answer.',
      },
      {
        type: 'note',
        text: 'This article is general information for PG owners, not tax advice. GST outcomes depend on how your agreements and bills are worded. Confirm your own case with a chartered accountant before you change what you charge.',
      },
      { type: 'h2', text: 'Step 1: What does the GST exemption for PGs actually say?' },
      {
        type: 'p',
        text: 'The exemption covers accommodation services where the value of supply is **up to ₹20,000 per month per person**, on the condition that the accommodation is provided for a **continuous period of 90 days or more**. It sits in the list of exempt services, so if a stay qualifies, no GST is charged on it at all.',
      },
      {
        type: 'p',
        text: 'Two things follow from that wording. First, the test is applied to each person, not to the building or the room. Second, both parts must be true together — a long stay above the amount, or a short stay below it, does not get this exemption.',
      },
      {
        type: 'checklist',
        items: [
          '**Per person:** divide the room charge by the number of people sharing it',
          '**Per month:** compare the monthly value charged to that person with ₹20,000',
          '**Continuous 90 days or more:** count from check-in; a tenant from early March to the end of May meets it',
          '**Both together:** if either condition fails, this exemption does not apply to that stay',
        ],
      },
      { type: 'h2', text: 'Step 2: How do you check the ₹20,000 limit for each tenant?' },
      {
        type: 'p',
        text: 'Work it out for every bed, not every room. The same building can have rooms that are clearly inside the limit and one premium room that is outside it.',
      },
      {
        type: 'table',
        head: ['Room', 'Monthly room charge', 'People', 'Per person', 'Within ₹20,000?'],
        rows: [
          ['Single, non-AC', '₹18,000', '1', '₹18,000', 'Yes'],
          ['Double sharing', '₹24,000', '2', '₹12,000', 'Yes'],
          ['Triple sharing', '₹45,000', '3', '₹15,000', 'Yes'],
          ['Single, AC with attached bath', '₹22,000', '1', '₹22,000', 'No'],
        ],
      },
      {
        type: 'p',
        text: 'If you charge per bed already, this step is simple: the bed rent is the per-person amount. If you quote a room price and let tenants split it, write down each person\'s share on their own record so the number is clear later.',
      },
      { type: 'h2', text: 'Step 3: What counts toward the ₹20,000?' },
      {
        type: 'p',
        text: 'This is where most owners get caught. Tax advisers commonly read the limit as the **full value you charge the person for the stay**, not just the line called "rent". If food, Wi-Fi or housekeeping are bundled into the monthly charge, they usually count.',
      },
      {
        type: 'table',
        head: ['Charge', 'How it is usually treated', 'What to do'],
        rows: [
          ['Bed or room rent', 'Counts', 'Show it as its own line'],
          ['Meals included in the monthly package', 'Usually counts', 'Show food as a separate, named line'],
          ['Wi-Fi, housekeeping, laundry included in the package', 'Usually counts', 'List what the package includes in the agreement'],
          ['Electricity billed on a sub-meter at actual units', 'Advisers differ', 'Bill it as units × rate on its own line; ask your CA'],
          ['Refundable security deposit', 'Advisers differ', 'Record it separately from monthly charges'],
          ['One-time charges (registration, key, cleaning on exit)', 'Advisers differ', 'Keep them off the monthly rent line'],
        ],
      },
      {
        type: 'p',
        text: '**Worked example:** a tenant pays ₹15,500 rent plus ₹5,000 for meals. Rent alone is inside the limit, but the monthly charge for the stay is ₹20,500 — over the limit. If meals were optional and billed only to tenants who choose them, the answer could be different. That is why the wording of your agreement and bills matters as much as the numbers.',
      },
      {
        type: 'p',
        text: 'Whatever your CA advises, the practical rule is the same: **keep every charge as its own line on the bill.** A single "₹20,500 — rent" line cannot be explained later. Separate lines for rent, food and [sub-meter electricity](/blog/pg-electricity-submeter-billing-guide) can.',
      },
      { type: 'h2', text: 'Step 4: How does the 90-day rule work in practice?' },
      {
        type: 'p',
        text: 'The condition is a continuous stay of 90 days or more. Most monthly PG tenants — students on a semester, working professionals on a job — meet it easily. The people who do not are the ones every PG also hosts:',
      },
      {
        type: 'ul',
        items: [
          'Interns and trainees on a 4–8 week programme',
          'Exam candidates and visiting parents staying a few nights',
          'Nightly guests on an empty bed between two monthly tenants',
          'A tenant who says "maybe two months" at check-in',
        ],
      },
      {
        type: 'p',
        text: 'The clean way to handle this is to **keep short stays separate from monthly tenants** from the first day, with their own dates and charges. How to treat a tenant who planned a long stay but left before 90 days is a question to put to your CA with the dates in front of you — another reason to record the check-in date on every tenant.',
      },
      { type: 'h2', text: 'Step 5: When can GST still apply to a PG?' },
      {
        type: 'checklist',
        items: [
          'Premium single rooms or co-living plans charged above ₹20,000 per person per month',
          'Short stays: nightly guests, visiting parents, interns or trainees staying under 90 days',
          'Packages where food and services push the monthly total over the limit',
        ],
      },
      {
        type: 'p',
        text: 'For taxable stays, check the current rate with a CA before you charge anything. Older guidance put PG accommodation at 12%. From 22 September 2025, Notification No. 15/2025–Central Tax (Rate) changed the rates for hotel accommodation (5% without input tax credit for rooms up to ₹7,500 per unit per day). Whether a particular PG stay is classified under that entry is not settled in the public guidance we found, so **do not copy a rate from a blog, including this one.**',
      },
      { type: 'h2', text: 'Step 6: Do PG owners need GST registration?' },
      {
        type: 'p',
        text: 'A business whose supplies are all exempt is generally not required to register. Once taxable stays come in, the usual threshold for service providers is **₹20 lakh aggregate turnover in a year** (₹10 lakh in special category states).',
      },
      {
        type: 'p',
        text: 'Exempt receipts are part of aggregate turnover. So an owner with ₹30 lakh a year of exempt monthly rent and ₹2 lakh of taxable short stays has an aggregate turnover of ₹32 lakh — above the threshold — even though the taxable part is small. If that sounds like your PG, get the calculation checked rather than assume you are below the line.',
      },
      { type: 'h2', text: 'Step 7: Which records prove the exemption?' },
      {
        type: 'p',
        text: 'GST questions are really record questions. If an officer or your CA asks whether a tenant met the conditions, you need to show the check-in date, the monthly charge per person and what that charge included. A register with one total per room cannot answer that.',
      },
      {
        type: 'checklist',
        items: [
          'One record per tenant with the bed, the check-in date and the monthly rent for that person',
          'A monthly bill per tenant with rent, food and electricity as separate lines',
          'Short-stay guests kept apart from monthly tenants, with their dates',
          'A numbered receipt for every payment',
          'A written agreement that says what the monthly charge includes',
          'A month-end export you can hand to your CA',
        ],
      },
      { type: 'h2', text: 'Step 8: How should you set up billing so GST stays simple?' },
      {
        type: 'ol',
        items: [
          '**Price per bed.** Even in shared rooms, put the per-person rent on each tenant record.',
          '**Name every charge.** Rent, food, electricity and any extra service each get their own line on the bill.',
          '**Make optional things optional.** If some tenants skip meals, bill food only to those who take it.',
          '**Separate short stays.** Book nightly guests and interns as short stays with dates, not as monthly tenants.',
          '**Issue a receipt for every payment,** including part payments.',
          '**Send your CA a monthly export** instead of a photo of the register.',
        ],
      },
      { type: 'h2', text: 'How RunMyPG keeps these records' },
      {
        type: 'checklist',
        items: [
          '**Tenant on a bed:** every tenant is tied to a bed with check-in date, phone, monthly rent and deposit',
          '**Monthly bills per tenant:** generated each month, with paid and pending shown clearly',
          '**Separate charge lines:** on the website you can add labelled charges such as food to a bill',
          '**Electricity:** sub-meter readings are added to bills as units × rate',
          '**Short stays:** nightly guests are booked separately on empty beds with their dates',
          '**Receipts and exports:** every payment gets a numbered receipt, and revenue, collection and occupancy reports export as CSV for your CA',
        ],
      },
      {
        type: 'p',
        text: 'RunMyPG does not calculate GST, issue tax invoices or file returns. It keeps the per-tenant facts your CA needs to make that call. See how [per-tenant bills and receipts](/pg-rent-collection-software) work, or try the free [rent receipt generator](/free-tools/pg-rent-receipt-generator).',
      },
      { type: 'h2', text: 'Conclusion' },
      {
        type: 'p',
        text: 'For most monthly PGs, GST is not charged on rent: the stay is long and the charge per person is under ₹20,000. The risk sits at the edges — premium rooms, bundled food that tips the total over the limit, and short stays mixed in with monthly tenants. Price per bed, bill every charge on its own line, keep short stays separate and keep the check-in date on every tenant. Then the GST question becomes a five-minute conversation with your CA instead of an argument.',
      },
    ],
    faqs: [
      {
        q: 'Is GST charged on PG rent in India?',
        a: 'Not when the stay is 90 days or more and the charge is ₹20,000 or less per person per month. Both conditions must be met.',
      },
      {
        q: 'Is the ₹20,000 limit per room or per person?',
        a: 'Per person. A double-sharing room at ₹24,000 a month is ₹12,000 per person, which is within the limit.',
      },
      {
        q: 'Does food count toward the ₹20,000 limit?',
        a: 'If meals are part of what you charge for the stay, they usually count. Optional meals billed separately may be treated differently. Confirm with your CA.',
      },
      {
        q: 'Are short stays in a PG exempt from GST?',
        a: 'Not under this exemption. Stays shorter than 90 continuous days do not meet the condition, even when the charge is low.',
      },
      {
        q: 'Does a PG owner need GST registration?',
        a: 'If all your stays are exempt, generally no. If you also have taxable stays, check whether your aggregate turnover — which includes exempt receipts — crosses ₹20 lakh a year (₹10 lakh in special category states).',
      },
      {
        q: 'What GST rate applies to a taxable PG stay?',
        a: 'Check with a CA. Rates for accommodation changed from 22 September 2025, and how they apply to PG stays is not settled in public guidance.',
      },
      {
        q: 'Is this article tax advice?',
        a: 'No. It is a summary for PG owners. Check your own case with a chartered accountant.',
      },
    ],
  },
  {
    slug: 'pg-food-complaints-mess-cost-per-tenant',
    title: 'PG Food Complaints: Why Tenants Leave Over the Mess and How Owners Fix It',
    description:
      'Food is the complaint that empties PG beds. Work out your real food cost per tenant, stop repeat complaints, and keep a record that shows what changed.',
    category: 'Operations',
    date: '2026-12-21',
    readMins: 8,
    keyPoints: [
      '**Most food complaints return because nothing is written down.** A complaint heard on WhatsApp is forgotten in a week.',
      '**Know your food cost per tenant** — a month of groceries, gas and kitchen salaries divided by tenants who eat.',
      '**Publish a weekly menu with fixed timings** and announce changes before they happen.',
      '**Log every complaint against the meal and the date,** then review the list weekly.',
      '**Fix the kitchen basics** — oil, hygiene, pest control, storage — and check FSSAI rules for your city.',
      '**Ask every leaving tenant why** they are leaving, so you know whether food is really the reason.',
    ],
    blocks: [
      {
        type: 'p',
        text: 'Short answer: most PG food complaints come back because nothing is written down. The owner hears about a bad meal on WhatsApp, talks to the cook, things improve for a few days and then slide back. The fix is boring and it works: **know what food costs you per tenant, fix the menu, log every complaint against the meal and date, and check the list every week.**',
      },
      {
        type: 'p',
        text: 'Food is also the one service every tenant uses three times a day. A slow Wi-Fi week is forgotten; a month of watery dal is not. This guide shows how to put numbers and a simple process behind your kitchen, so complaints turn into fixes instead of arguments.',
      },
      { type: 'h2', text: 'Step 1: What do PG tenants actually complain about?' },
      {
        type: 'p',
        text: 'Read tenant accounts in Indian news coverage and on complaint sites and the same list appears again and again. A Delhi student told The Wire that improvements in her PG food lasted only a few days before it got worse again. Bengaluru students told Deccan Herald they skipped PG meals and ate junk food instead.',
      },
      {
        type: 'checklist',
        items: [
          'Undercooked rice and dal, or food served cold',
          'The same sabzi all week with no variety',
          'Hair or insects in food',
          'Oil reused for days',
          'Meals served late or not matching the promised timings',
          'Portions running out for tenants who come late',
        ],
      },
      {
        type: 'p',
        text: 'It also turns public. In 2025 a Mangaluru PG resident left a one-star Google review about insects in the food and dirty toilets, and the dispute that followed ended up with the police and in national news. One bad review about food is read by every person who searches for your PG next month.',
      },
      { type: 'h2', text: 'Step 2: Why is food a business problem, not just a kitchen problem?' },
      {
        type: 'checklist',
        items: [
          '**Empty beds:** a tenant who leaves over food takes a full month\'s rent with them until the bed is filled',
          '**Silent resentment:** tenants who stop eating your food still pay for it until they move out',
          '**Reviews:** comments about food scare away the next enquiry before they visit',
          '**Rules:** in Bengaluru, municipal rules introduced in 2024 require PGs that serve food to hold an FSSAI licence, and other cities may follow',
        ],
      },
      {
        type: 'p',
        text: 'If you want to see what one empty bed really costs, the [PG profit per bed guide](/blog/pg-business-profit-per-bed-break-even) works through the numbers. In most leased PGs it is far more than the rent of that one bed.',
      },
      { type: 'h2', text: 'Step 3: How do you calculate food cost per tenant?' },
      {
        type: 'p',
        text: 'Most owners cannot say what one tenant\'s food costs them, so every complaint turns into "food is expensive" versus "food is bad". Add one month of kitchen costs and divide by the number of tenants who eat.',
      },
      {
        type: 'table',
        head: ['Cost (one month, 30 tenants, 3 meals a day)', 'Amount'],
        rows: [
          ['Groceries, vegetables and milk', '₹1,20,000'],
          ['Cook and helper salaries', '₹28,000'],
          ['Cooking gas', '₹6,000'],
          ['**Total kitchen cost**', '**₹1,54,000**'],
          ['**Per tenant per month** (÷ 30)', '**about ₹5,130**'],
          ['Per tenant per day', 'about ₹171'],
          ['Per meal', 'about ₹57'],
        ],
      },
      {
        type: 'p',
        text: 'Now compare that number with what you charge. If food is bundled into rent, you know how much of each rent goes to the kitchen. If you are under-charging, **raise the price openly instead of quietly cutting quality** — tenants notice cuts long before they notice a fair price change.',
      },
      {
        type: 'note',
        text: 'Do this every month, not once. Vegetable and gas prices move, and the per-tenant number is the only way to see a slow rise before it eats your margin.',
      },
      { type: 'h2', text: 'Step 4: How should you plan the menu?' },
      {
        type: 'p',
        text: 'A written weekly menu does two jobs: it gives the cook a standard, and it tells tenants what to expect. Keep it simple and rotate it.',
      },
      {
        type: 'table',
        head: ['Day', 'Breakfast', 'Lunch', 'Dinner'],
        rows: [
          ['Monday', 'Poha', 'Rice, dal, seasonal sabzi, roti', 'Rajma chawal, salad'],
          ['Tuesday', 'Idli, sambar', 'Rice, sambar, poriyal, roti', 'Roti, mixed veg, dal'],
          ['Wednesday', 'Aloo paratha, curd', 'Rice, kadhi, sabzi', 'Veg pulao, raita'],
          ['Thursday', 'Upma', 'Rice, dal, sabzi, roti', 'Chole, roti, rice'],
          ['Friday', 'Bread, omelette or paneer bhurji', 'Rice, dal, sabzi, roti', 'Roti, paneer or egg curry'],
          ['Saturday', 'Dosa, chutney', 'Rice, rasam, sabzi', 'Biryani or khichdi, raita'],
          ['Sunday', 'Puri, aloo sabzi', 'Special lunch', 'Light dinner'],
        ],
      },
      {
        type: 'checklist',
        items: [
          'Fixed timings for breakfast, lunch and dinner, written next to the menu',
          'At least one change a week that tenants asked for',
          'Changes announced to every tenant before they happen, not discovered at the table',
          'The cook knows the menu is the standard, not a suggestion',
        ],
      },
      {
        type: 'p',
        text: 'Announcing changes is easier when you can message everyone at once — see [how to send notices to all PG tenants](/blog/pg-tenant-notices-whatsapp-email).',
      },
      { type: 'h2', text: 'Step 5: How do you log and close food complaints?' },
      {
        type: 'p',
        text: '"Food is bad" cannot be fixed. "Dinner rice undercooked on Tuesday and Thursday" can. When each complaint is written down with the meal, the date and what was done, patterns appear within two weeks: one cook\'s shift, one supplier, one dish.',
      },
      {
        type: 'table',
        head: ['Date', 'Meal', 'Complaint', 'Action taken', 'Status'],
        rows: [
          ['Tue 8 Dec', 'Dinner', 'Rice undercooked', 'Told evening cook; checked next day', 'Closed'],
          ['Thu 10 Dec', 'Dinner', 'Rice undercooked again', 'Changed rice brand; owner tasted', 'Closed'],
          ['Sat 12 Dec', 'Lunch', 'Food ran out at 1:45 pm', 'Cook 10% more on weekends', 'Closed'],
        ],
      },
      {
        type: 'p',
        text: 'You also have proof of what you fixed when a tenant says nothing ever changes. A [support ticket list](/blog/pg-tenant-support-ticket-management) does this better than a group chat, because each complaint has a status and nothing scrolls away.',
      },
      { type: 'h2', text: 'Step 6: Which kitchen basics stop the worst complaints?' },
      {
        type: 'checklist',
        items: [
          'Cooking oil changed on a fixed schedule, not "when it looks dark"',
          'Hair nets and a hand-washing point for kitchen staff',
          'Pest control booked on a calendar, not after a complaint',
          'Covered storage for grains and a fridge for cooked food',
          'Drinking water filter serviced on a schedule',
          'An FSSAI registration or licence where your city or turnover requires it',
        ],
      },
      { type: 'h2', text: 'Step 7: What should you ask every tenant who leaves?' },
      {
        type: 'p',
        text: 'Ask one question — **"what would have made you stay?"** — and write the answer down. After five or six exits you will know whether food is costing you tenants, or whether it is rent, commute or Wi-Fi. Without that list, every owner assumes the reason they already believe.',
      },
      { type: 'h2', text: 'How RunMyPG helps you run this' },
      {
        type: 'checklist',
        items: [
          '**Expenses:** record groceries, gas and other kitchen spends as they happen; staff salary payments are added as expenses automatically, so the month shows your real food cost',
          '**Monthly profit:** rent collected minus expenses for each property, so you see whether the kitchen is eating your margin',
          '**Support tickets:** log each food complaint with a priority and status, and close it when it is fixed, instead of losing it in a group chat',
          '**Notices:** menu changes and meal-time changes go out from a template to every active tenant\'s number, opened in WhatsApp for you to send',
          '**Bills:** on the website you can add food as a labelled charge on a tenant\'s bill when meals are optional',
        ],
      },
      {
        type: 'p',
        text: 'RunMyPG does not plan menus, manage kitchen stock or handle FSSAI paperwork. It keeps the money and the complaint record in one place so food decisions are based on numbers, not arguments. See the full [PG management software](/pg-management-software) overview, or check your margins with the free [PG profit calculator](/free-tools/pg-profit-calculator).',
      },
      { type: 'h2', text: 'Conclusion' },
      {
        type: 'p',
        text: 'Food complaints are not solved by one strict talk with the cook. They are solved by a number (cost per tenant), a standard (the weekly menu), a record (the complaint log) and a habit (a weekly review). Owners who do those four things stop hearing the same complaint every month — and stop losing tenants they never knew were unhappy.',
      },
    ],
    faqs: [
      {
        q: 'How do I calculate food cost per tenant in a PG?',
        a: 'Add one month of groceries, vegetables, milk, gas and kitchen staff salaries, then divide by the number of tenants who eat.',
      },
      {
        q: 'What is a typical PG meal price in India?',
        a: 'Consumer guides in 2026 list roughly ₹3,500 to ₹8,000 a month for two to three meals a day. It varies a lot by city and menu.',
      },
      {
        q: 'Do PGs need an FSSAI licence?',
        a: 'It depends on your city and food turnover. Bengaluru requires PGs that serve food to hold one under rules introduced in 2024.',
      },
      {
        q: 'How do I stop repeat food complaints?',
        a: 'Publish a fixed weekly menu, log every complaint with the meal and date, review the log weekly, and announce changes before they happen.',
      },
      {
        q: 'Should I raise food charges or cut costs?',
        a: 'If your cost per tenant is higher than what you charge, raise the price openly. Quiet quality cuts lead to complaints and move-outs.',
      },
    ],
  },
  {
    slug: 'pg-business-profit-per-bed-break-even',
    title: 'PG Business Profit Per Bed: Break-Even Occupancy Math Before You Lease a Building',
    description:
      'How much does a PG really earn per bed? Work out break-even occupancy, what one empty bed costs, and the checks to run before signing a building lease.',
    category: 'Guides',
    cover: 'building',
    date: '2026-12-21',
    readMins: 8,
    keyPoints: [
      '**A PG makes money only on beds filled above its break-even point.**',
      '**Break-even beds = monthly fixed costs ÷ (average rent per bed − per-bed cost).**',
      '**A typical leased PG breaks even at around 70% occupancy;** the worked example below lands at 72%.',
      '**Every empty bed costs its full contribution** — rent minus per-bed cost — not just the rent you did not collect.',
      '**Going from 80% to 90% full can double profit** in the same building.',
      '**Run the numbers before you sign a lease,** including rent escalation, lock-in and local licences.',
    ],
    blocks: [
      {
        type: 'p',
        text: 'Short answer: a PG makes money only on the beds filled above its break-even point. **Break-even beds = monthly fixed costs ÷ (average rent per bed − variable cost per occupied bed).** In a typical leased PG that lands somewhere around 70% occupancy, which is why two PGs with the same rent can earn very different money: the one that stays 90% full earns several times more than the one at 75%.',
      },
      {
        type: 'p',
        text: 'Most "start a PG business" guides list setup costs and stop there. The question owners actually lose sleep over comes later: why does the PG look full but the bank balance not move? The answer is almost always occupancy math that nobody wrote down before signing the lease. This guide builds that math step by step with one worked example you can copy.',
      },
      { type: 'h2', text: 'Step 1: How do you split PG costs into fixed and per-bed?' },
      {
        type: 'p',
        text: 'Every cost in a PG belongs in one of two buckets. Getting this split right is the whole trick.',
      },
      {
        type: 'table',
        head: ['Fixed costs (paid even with empty beds)', 'Per-bed costs (rise with each tenant)'],
        rows: [
          ['Building lease or loan EMI', 'Food — groceries, vegetables, milk'],
          ['Caretaker, cook and security salaries', 'Room electricity, if not billed to tenants'],
          ['Common-area electricity and water pumps', 'Water'],
          ['Internet', 'Toiletries and cleaning supplies'],
          ['Cleaning and maintenance', 'Laundry'],
        ],
      },
      {
        type: 'p',
        text: '**Contribution per bed** is the average rent minus the per-bed cost. It is what each filled bed puts toward the fixed costs — and, after break-even, toward profit.',
      },
      { type: 'h2', text: 'Step 2: How do you calculate break-even occupancy?' },
      {
        type: 'p',
        text: 'Here is a worked example for a 40-bed leased PG. Replace the numbers with your own.',
      },
      {
        type: 'table',
        head: ['Item', 'Amount'],
        rows: [
          ['Average rent per bed', '₹12,000'],
          ['Per-bed cost (food, water, supplies)', '₹3,500'],
          ['**Contribution per filled bed**', '**₹8,500**'],
          ['Lease', '₹1,60,000'],
          ['Staff salaries', '₹40,000'],
          ['Common utilities and internet', '₹25,000'],
          ['Maintenance', '₹15,000'],
          ['**Total fixed costs per month**', '**₹2,40,000**'],
        ],
      },
      {
        type: 'p',
        text: 'Break-even = ₹2,40,000 ÷ ₹8,500 = 28.2. You need **29 filled beds — about 72% occupancy — just to stop losing money.** Industry analyses quoted by PG software and consulting sites put break-even for leased PGs in a similar range, around two-thirds full, which matches this example.',
      },
      { type: 'h2', text: 'Step 3: What does occupancy do to profit?' },
      {
        type: 'p',
        text: 'Same building, same rent, same costs. Only the number of filled beds changes:',
      },
      {
        type: 'table',
        head: ['Beds filled', 'Occupancy', 'Contribution', 'Monthly profit'],
        rows: [
          ['28', '70%', '₹2,38,000', 'Loss of about ₹2,000'],
          ['32', '80%', '₹2,72,000', '₹32,000'],
          ['36', '90%', '₹3,06,000', '₹66,000'],
          ['40', '100%', '₹3,40,000', '₹1,00,000'],
        ],
      },
      {
        type: 'p',
        text: 'Going from 80% to 90% full **doubles the profit**. That is the single most important number in this guide: above break-even, every extra bed goes almost straight to profit.',
      },
      { type: 'h2', text: 'Step 4: What does one empty bed really cost?' },
      {
        type: 'p',
        text: 'An empty bed costs its **contribution**, not its per-bed cost. In the example that is ₹8,500 a month. A bed that sits empty for three weeks between tenants costs about ₹6,000 — every time it happens.',
      },
      {
        type: 'checklist',
        items: [
          'Ask for move-out notice early and start showing the bed before it is empty',
          'Keep a list of enquiries with budget and move-in date so you can call them the day a bed opens',
          'Use short stays to earn from a bed during a gap — see [turning empty beds into nightly income](/blog/empty-pg-beds-nightly-stays)',
          'Fix the reasons tenants leave — food, Wi-Fi, cleanliness — before they become empty beds',
        ],
      },
      {
        type: 'p',
        text: 'For more ways to fill beds, read [how to fill vacant PG rooms fast](/blog/how-to-fill-pg-vacant-rooms) and [using an enquiry tracker](/blog/pg-enquiry-tracker-fill-beds-faster).',
      },
      { type: 'h2', text: 'Step 5: Should you raise rent or fill more beds?' },
      {
        type: 'p',
        text: 'Both help, but compare them honestly. At 32 filled beds, raising rent by ₹500 a bed adds ₹16,000 a month — if nobody leaves over it. Filling one more bed adds ₹8,500. If a rent rise costs you two tenants, you are worse off than before. Price against nearby PGs with the same sharing, food and AC, and raise rent at renewal with notice, not mid-stay.',
      },
      { type: 'h2', text: 'Step 6: How much does PG setup cost, and how long is payback?' },
      {
        type: 'p',
        text: 'Guides published in 2026 estimate furnishing and setup at roughly **₹20,000 to ₹45,000 per bed**, depending on furniture, AC and finish.',
      },
      {
        type: 'table',
        head: ['Item', 'Example'],
        rows: [
          ['Setup per bed', '₹30,000'],
          ['Setup for 40 beds', '₹12,00,000 (plus the landlord\'s deposit)'],
          ['Monthly profit at 90% occupancy', '₹66,000'],
          ['Payback at 90%', 'about 18 months'],
          ['Payback at 80% (₹32,000 a month)', 'about 3 years'],
        ],
      },
      { type: 'h2', text: 'Step 7: What should you check before signing a lease?' },
      {
        type: 'checklist',
        items: [
          'Work out break-even occupancy with your real numbers, not the broker\'s',
          'Check the yearly rent escalation; a 5% to 10% raise a year moves break-even up every year',
          'Count the lock-in period and the deposit you lose if you exit early',
          'Price nearby PGs with the same sharing, food and AC; your rent assumption must match the street',
          'Budget for local rules: trade licence, fire safety, CCTV and an FSSAI licence if you serve food (Bengaluru made these mandatory in 2024)',
          'Plan how you will fill the first 70% of beds in the first three months',
        ],
      },
      { type: 'h2', text: 'Step 8: Which three numbers should you watch every month?' },
      {
        type: 'ol',
        items: [
          '**Occupancy:** filled beds out of total, and the beds leaving soon',
          '**Collection:** rent actually received this month, not rent billed',
          '**Profit:** rent collected minus every expense, per property',
        ],
      },
      {
        type: 'p',
        text: 'Staff salaries are usually the biggest cost after rent, so record them as they are paid — see [tracking caretaker salary and expenses](/blog/pg-caretaker-staff-salary-expenses-profit).',
      },
      { type: 'h2', text: 'How RunMyPG shows these numbers' },
      {
        type: 'checklist',
        items: [
          '**Bed map:** every bed shown as occupied or vacant; beds with a move-out date are flagged as leaving soon',
          '**Enquiry tracker:** calls and walk-ins with budget and source, turned into a check-in when they book',
          '**Monthly bills:** paid versus pending, so collection is a real number',
          '**Expenses and salaries:** recorded as they happen, with staff salary payments added as expenses automatically',
          '**Dashboard:** rent collected minus expenses for each month',
          '**Multiple properties:** each PG has its own numbers, so you can see which building is above break-even',
        ],
      },
      {
        type: 'p',
        text: 'For a quick first estimate before you sign anything, use the free [PG profit calculator](/free-tools/pg-profit-calculator), then put the real numbers into RunMyPG once tenants move in. See how [room and bed management](/room-and-bed-management) works.',
      },
      { type: 'h2', text: 'Conclusion' },
      {
        type: 'p',
        text: 'A PG is a fixed-cost business. Below break-even you lose money however hard you work; above it, almost every extra bed is profit. Write down your fixed costs, your per-bed cost and your break-even occupancy before you sign a lease — then watch occupancy, collection and profit every month. Owners who know these three numbers make better decisions on rent, staff and the next building.',
      },
    ],
    faqs: [
      {
        q: 'How do I calculate PG break-even occupancy?',
        a: 'Divide monthly fixed costs by (average rent per bed minus per-bed cost). That gives break-even beds; divide by total beds for the occupancy percentage.',
      },
      {
        q: 'What occupancy does a PG need to make a profit?',
        a: 'Often around 70% for a leased building, but it depends on your lease, staff costs and rent. Work it out with your own numbers.',
      },
      {
        q: 'How much does one empty bed cost a PG?',
        a: 'Its rent minus its per-bed cost, every month it stays empty. In the example above that is ₹8,500 a month.',
      },
      {
        q: 'How much does it cost to set up a PG per bed in India?',
        a: 'Guides published in 2026 estimate about ₹20,000 to ₹45,000 per bed, depending on furniture, AC and finish.',
      },
      {
        q: 'Is a PG business profitable in India?',
        a: 'It can be, when occupancy stays well above break-even. The same building can lose money at 70% occupancy and earn well at 90%.',
      },
    ],
  },
];
