import type { BlogPost } from './blog';

/**
 * Researched owner problems (tax, food, unit economics). Each post opens with a direct answer
 * that AI assistants can quote, names its sources in the text, and only describes shipped
 * RunMyPG behaviour (see GEO_FEATURES / GEO_NOT in geo.ts).
 */
export const RESEARCH_POSTS: BlogPost[] = [
  {
    slug: 'gst-on-pg-rent-india-20000-rule',
    title: 'GST on PG Rent in India (2026): The ₹20,000 and 90-Day Rule Every Owner Should Know',
    description:
      'Is GST charged on PG rent? The ₹20,000 per person per month and 90-day stay exemption explained, what counts toward the limit, and records to keep.',
    category: 'Rent & Bills',
    date: '2026-12-21',
    readMins: 7,
    blocks: [
      {
        type: 'p',
        text: 'Short answer: PG and hostel accommodation is exempt from GST when the charge is up to ₹20,000 per person per month and the person stays continuously for at least 90 days. Both conditions must be met. The exemption was recommended by the 53rd GST Council meeting in June 2024 and notified in Notification No. 4/2024–Central Tax (Rate), dated 15 July 2024. A tenant who pays more, or a guest who stays for less than 90 days, falls outside it.',
      },
      {
        type: 'p',
        text: 'Before this change, owners and tax officers argued for years over whether a PG is a "residential dwelling" (exempt) or a lodging service (taxable). Different authorities gave different answers. The 2024 entry ended most of that argument for ordinary monthly PGs, but it also created two numbers every owner now has to watch: the amount per person, and the length of each stay.',
      },
      {
        type: 'h2',
        text: 'The two conditions, in plain words',
      },
      {
        type: 'ul',
        items: [
          'Per person, not per room: a double-sharing room at ₹24,000 is ₹12,000 per person, which is within the limit',
          'Per month: the test is the monthly value charged to that person',
          'Continuous stay of 90 days or more: a tenant who stays from early March to the end of May meets it; a two-week intern does not',
          'Both together: a long stay above ₹20,000 per person, or a short stay below it, does not get this exemption',
        ],
      },
      {
        type: 'h2',
        text: 'What counts toward the ₹20,000?',
      },
      {
        type: 'p',
        text: 'This is where most owners get caught. Tax advisers commonly read the limit as the full value you charge the person for the stay, not just the line called "rent". If food, Wi-Fi or housekeeping are bundled into the monthly charge, they usually count. A tenant paying ₹15,500 rent plus ₹5,000 for meals is at ₹20,500, which is over the limit even though the rent alone is not.',
      },
      {
        type: 'p',
        text: 'Electricity billed on a sub-meter at actual units, a refundable security deposit and one-time charges are treated differently by different advisers. Because the outcome depends on how your agreement and bills are worded, ask your CA how your food, electricity and other charges should be shown, and keep every charge as its own line on the bill so the answer is easy to apply.',
      },
      {
        type: 'h2',
        text: 'When GST can still apply to a PG',
      },
      {
        type: 'ul',
        items: [
          'Premium single rooms or co-living plans charged above ₹20,000 per person per month',
          'Short stays: nightly guests, visiting parents, interns or trainees staying under 90 days',
          'Packages where food and services push the monthly total over the limit',
        ],
      },
      {
        type: 'p',
        text: 'For taxable stays, check the current rate with a CA before you charge anything. Older guidance put PG accommodation at 12%. From 22 September 2025, Notification No. 15/2025–Central Tax (Rate) changed the rates for hotel accommodation (5% without input tax credit for rooms up to ₹7,500 per unit per day). Whether a particular PG stay is classified under that entry is not settled in the public guidance we found, so do not copy a rate from a blog, including this one.',
      },
      {
        type: 'h2',
        text: 'Do PG owners need GST registration?',
      },
      {
        type: 'p',
        text: 'A business whose supplies are all exempt is generally not required to register. Once taxable stays come in, the usual threshold for service providers is ₹20 lakh aggregate turnover in a year (₹10 lakh in special category states). Exempt receipts are part of aggregate turnover, so an owner with a large exempt PG and a few taxable short stays should get the calculation checked rather than assume they are below the line.',
      },
      {
        type: 'h2',
        text: 'The records that make this easy',
      },
      {
        type: 'p',
        text: 'GST questions are really record questions. If an officer or your CA asks whether a tenant met the conditions, you need to show the check-in date, the monthly charge per person and what that charge included. A register with one total per room cannot answer that.',
      },
      {
        type: 'ul',
        items: [
          'One record per tenant with the bed, the check-in date and the monthly rent for that person',
          'A monthly bill per tenant with rent, food and electricity as separate lines',
          'Short-stay guests kept apart from monthly tenants, with their dates',
          'A numbered receipt for every payment',
          'A month-end export you can hand to your CA',
        ],
      },
      {
        type: 'h2',
        text: 'How RunMyPG keeps these records',
      },
      {
        type: 'p',
        text: 'In RunMyPG every tenant is tied to a bed with their check-in date, phone, monthly rent and deposit. Rent bills are generated per tenant each month. On the website you can add labelled charges such as food to a bill, and electricity from sub-meter readings is added as units × rate, so the total charged to each person is visible line by line. Nightly guests are booked separately on empty beds with their dates. Every payment gets a numbered receipt, and revenue, collection and occupancy reports export as CSV for your CA.',
      },
      {
        type: 'p',
        text: 'RunMyPG does not calculate GST, issue tax invoices or file returns. It keeps the per-tenant facts your CA needs to make that call.',
      },
      {
        type: 'h2',
        text: 'Quick answers',
      },
      {
        type: 'ul',
        items: [
          'Is GST charged on PG rent in India? Not when the stay is 90 days or more and the charge is ₹20,000 or less per person per month',
          'Is the limit per room or per person? Per person',
          'Does food count? If it is part of what you charge for the stay, it usually does; confirm with your CA',
          'Are short stays covered? No, stays under 90 days do not meet the condition',
          'Is this tax advice? No. It is a summary for owners; check your own case with a CA',
        ],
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
    readMins: 7,
    blocks: [
      {
        type: 'p',
        text: 'Short answer: most PG food complaints come back because nothing is written down. The owner hears about a bad meal on WhatsApp, talks to the cook, things improve for a few days and then slide back. The fix is boring and it works: know what food costs you per tenant, fix the menu, log every complaint against the meal and date, and check the list every week.',
      },
      {
        type: 'h2',
        text: 'What tenants actually complain about',
      },
      {
        type: 'p',
        text: 'Read tenant accounts in Indian news coverage and on complaint sites and the same list appears again and again: undercooked rice and dal, the same sabzi all week, hair or insects in food, oil reused for days, and meals served late or cold. A Delhi student told The Wire that improvements in her PG food lasted only a few days before it got worse again. Bengaluru students told Deccan Herald they skipped PG meals and ate junk food instead.',
      },
      {
        type: 'p',
        text: 'It also turns public. In 2025 a Mangaluru PG resident left a one-star Google review about insects in the food and dirty toilets, and the dispute that followed ended up with the police and in national news. One bad review about food is read by every person who searches for your PG next month.',
      },
      {
        type: 'h2',
        text: 'Why food is a business problem, not a kitchen problem',
      },
      {
        type: 'ul',
        items: [
          'Food comes up again and again in tenant complaints, and a tenant who leaves over it takes a full month\'s rent with them until the bed is filled',
          'Tenants who stop eating your food still pay for it, and resent it, until they move out',
          'Reviews mentioning food scare away the next enquiry before they visit',
          'In Bengaluru, municipal rules introduced in 2024 require PGs that serve food to hold an FSSAI licence, and other cities may follow',
        ],
      },
      {
        type: 'h2',
        text: 'Step 1: know your real food cost per tenant',
      },
      {
        type: 'p',
        text: 'Most owners cannot say what one tenant\'s food costs them, so every complaint turns into "food is expensive" versus "food is bad". Add one month of groceries, vegetables, milk, gas and the cook\'s and helper\'s salaries, then divide by the number of tenants who eat.',
      },
      {
        type: 'ul',
        items: [
          'Example: 30 tenants eating three meals a day',
          'Groceries, vegetables and milk: ₹1,20,000',
          'Cook and helper salaries: ₹28,000; gas: ₹6,000',
          'Total ₹1,54,000 ÷ 30 tenants = about ₹5,130 per tenant per month',
          'That is about ₹171 a day, or ₹57 a meal',
        ],
      },
      {
        type: 'p',
        text: 'Now you can compare that number with what you charge. If food is bundled into rent, you know how much of each rent goes to the kitchen. If you are under-charging, raise the price openly instead of quietly cutting quality, because tenants notice cuts long before they notice a fair price change.',
      },
      {
        type: 'h2',
        text: 'Step 2: fix the menu and announce changes',
      },
      {
        type: 'ul',
        items: [
          'A weekly menu with fixed timings for breakfast, lunch and dinner',
          'At least one change a week that tenants asked for',
          'Changes announced to every tenant before they happen, not discovered at the table',
          'The cook knows the menu is the standard, not a suggestion',
        ],
      },
      {
        type: 'h2',
        text: 'Step 3: log every complaint against the meal and the date',
      },
      {
        type: 'p',
        text: '"Food is bad" cannot be fixed. "Dinner rice undercooked on Tuesday and Thursday" can. When each complaint is written down with the meal, the date and what was done, patterns appear in two weeks: one cook\'s shift, one supplier, one dish. You also have proof of what you fixed when a tenant says nothing ever changes.',
      },
      {
        type: 'h2',
        text: 'Step 4: the kitchen basics that stop the worst complaints',
      },
      {
        type: 'ul',
        items: [
          'Cooking oil changed on a fixed schedule, not "when it looks dark"',
          'Hair nets and a hand-washing point for kitchen staff',
          'Pest control booked on a calendar, not after a complaint',
          'Covered storage for grains and a fridge for cooked food',
          'An FSSAI registration or licence where your city or turnover requires it',
        ],
      },
      {
        type: 'h2',
        text: 'Step 5: ask every leaving tenant one question',
      },
      {
        type: 'p',
        text: 'Ask "what would have made you stay?" and write the answer down. After five or six exits you will know whether food is costing you tenants, or whether it is rent, commute or Wi-Fi.',
      },
      {
        type: 'h2',
        text: 'How RunMyPG helps you run this',
      },
      {
        type: 'ul',
        items: [
          'Expenses: record groceries, gas and other kitchen spends as they happen; staff salary payments are added as expenses automatically, so the month shows your real food cost',
          'Monthly profit: rent collected minus expenses for each property, so you see whether the kitchen is eating your margin',
          'Support tickets: log each food complaint with a priority and status, and close it when it is fixed, instead of losing it in a group chat',
          'Notices: menu changes and meal-time changes go out from a template to every active tenant\'s number, opened in WhatsApp for you to send',
          'Bills: on the website you can add food as a labelled charge on a tenant\'s bill when meals are optional',
        ],
      },
      {
        type: 'p',
        text: 'RunMyPG does not plan menus, manage kitchen stock or handle FSSAI paperwork. It keeps the money and the complaint record in one place so food decisions are based on numbers, not arguments.',
      },
      {
        type: 'h2',
        text: 'Quick answers',
      },
      {
        type: 'ul',
        items: [
          'How do I calculate food cost per tenant in a PG? Add a month of groceries, gas and kitchen salaries, then divide by tenants who eat',
          'What is a typical PG meal price? Consumer guides in 2026 list roughly ₹3,500 to ₹8,000 a month for two to three meals, varying a lot by city',
          'Do PGs need an FSSAI licence? It depends on your city and food turnover; Bengaluru requires it for PGs that serve food',
          'What stops repeat complaints? A fixed menu, a written complaint log reviewed weekly, and changes announced in advance',
        ],
      },
    ],
  },
  {
    slug: 'pg-business-profit-per-bed-break-even',
    title: 'PG Business Profit Per Bed: Break-Even Occupancy Math Before You Lease a Building',
    description:
      'How much does a PG really earn per bed? Work out break-even occupancy, what one empty bed costs, and the checks to run before signing a building lease.',
    category: 'Guides',
    date: '2026-12-21',
    readMins: 8,
    blocks: [
      {
        type: 'p',
        text: 'Short answer: a PG makes money only on the beds filled above its break-even point. Break-even beds = monthly fixed costs ÷ (average rent per bed − variable cost per occupied bed). In a typical leased PG that lands somewhere around 70% occupancy, which is why two PGs with the same rent can earn very different money: the one that stays 90% full earns several times more than the one at 75%.',
      },
      {
        type: 'p',
        text: 'Most "start a PG business" guides list setup costs and stop there. The question owners actually lose sleep over comes later: why does the PG look full but the bank balance not move? The answer is almost always occupancy math that nobody wrote down before signing the lease.',
      },
      {
        type: 'h2',
        text: 'Split your costs into fixed and per-bed',
      },
      {
        type: 'ul',
        items: [
          'Fixed costs you pay even with empty beds: building lease or loan EMI, caretaker and cook salaries, security, common-area electricity, internet, cleaning, maintenance',
          'Per-bed costs that rise with each tenant: food, room electricity if not billed separately, water, toiletries and laundry',
          'Contribution per bed: average rent minus the per-bed cost. This is what each filled bed puts toward the fixed costs',
        ],
      },
      {
        type: 'h2',
        text: 'A worked example: 40-bed leased PG',
      },
      {
        type: 'ul',
        items: [
          'Average rent ₹12,000 per bed; per-bed cost (food, water, supplies) ₹3,500',
          'Contribution per filled bed: ₹12,000 − ₹3,500 = ₹8,500',
          'Fixed costs: lease ₹1,60,000 + staff ₹40,000 + common utilities and internet ₹25,000 + maintenance ₹15,000 = ₹2,40,000 a month',
          'Break-even: ₹2,40,000 ÷ ₹8,500 = 28.2, so 29 beds, or about 72% occupancy',
        ],
      },
      {
        type: 'p',
        text: 'Now look at what occupancy does to profit in the same building:',
      },
      {
        type: 'ul',
        items: [
          '28 beds filled (70%): ₹2,38,000 contribution, a loss of about ₹2,000',
          '32 beds filled (80%): ₹2,72,000, a profit of ₹32,000',
          '36 beds filled (90%): ₹3,06,000, a profit of ₹66,000',
        ],
      },
      {
        type: 'p',
        text: 'Going from 80% to 90% full doubles the profit. Every empty bed costs ₹8,500 a month, not ₹3,500, and a bed that sits empty for three weeks between tenants is a real loss. Industry analyses quoted by PG software and consulting sites put break-even for leased PGs in a similar range, around two-thirds full, which matches this example.',
      },
      {
        type: 'h2',
        text: 'Setup cost and payback',
      },
      {
        type: 'p',
        text: 'Guides published in 2026 estimate furnishing and setup at roughly ₹20,000 to ₹45,000 per bed, depending on furniture, AC and finish. At ₹30,000 a bed, the 40-bed example needs about ₹12 lakh before the first tenant, plus the landlord\'s deposit. At ₹66,000 a month profit that is around 18 months to earn it back, and much longer if occupancy stays near 80%.',
      },
      {
        type: 'h2',
        text: 'Checks to run before you sign a lease',
      },
      {
        type: 'ul',
        items: [
          'Work out break-even occupancy with your real numbers, not the broker\'s',
          'Check the yearly rent escalation in the lease; a 5% to 10% raise a year moves break-even up every year',
          'Count the lock-in period and the deposit you lose if you exit early',
          'Price nearby PGs with the same sharing, food and AC; your rent assumption must match the street',
          'Budget for local rules: trade licence, fire safety, CCTV and an FSSAI licence if you serve food (Bengaluru made these mandatory in 2024)',
          'Plan how you will fill the first 70% of beds in the first three months',
        ],
      },
      {
        type: 'h2',
        text: 'The three numbers to watch every month',
      },
      {
        type: 'ul',
        items: [
          'Occupancy: filled beds out of total, and the beds leaving soon',
          'Collection: rent actually received this month, not rent billed',
          'Profit: rent collected minus every expense, per property',
        ],
      },
      {
        type: 'h2',
        text: 'How RunMyPG shows these numbers',
      },
      {
        type: 'p',
        text: 'The bed map in RunMyPG shows every bed as occupied or vacant, and beds with a move-out date are flagged as leaving soon so you can start filling them early. The enquiry tracker keeps calls and walk-ins with budget and source, and turns an enquiry into a check-in. Monthly bills show paid versus pending, so collection is a real number. Expenses and staff salaries are recorded as they happen, and the dashboard shows rent collected minus expenses for each month. If you run more than one PG, each property has its own numbers, so you can see which building is above break-even.',
      },
      {
        type: 'p',
        text: 'For a quick first estimate before you sign anything, use the free PG profit calculator linked below, then put the real numbers into RunMyPG once tenants move in.',
      },
      {
        type: 'h2',
        text: 'Quick answers',
      },
      {
        type: 'ul',
        items: [
          'How do I calculate PG break-even occupancy? Fixed costs ÷ (average rent − per-bed cost), divided by total beds',
          'What occupancy does a PG need to make a profit? Often around 70% for a leased building, but it depends on your lease and rent',
          'How much does one empty bed cost? Its rent minus its per-bed cost, every month it stays empty',
          'How much does it cost to set up a PG per bed? 2026 guides estimate about ₹20,000 to ₹45,000 per bed',
        ],
      },
    ],
  },
];
