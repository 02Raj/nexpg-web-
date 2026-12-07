/**
 * Single source for the free PG owner tools: hub cards, page metadata, FAQs and JSON-LD.
 * Upsell copy must only describe features that exist in the RunMyPG console today.
 */
export type FreeToolFaq = { q: string; a: string };

export type FreeTool = {
  slug: string;
  path: string;
  /** Visible H1 / product name. */
  name: string;
  /** Short name for strips, nav and breadcrumbs. */
  shortName: string;
  kicker: string;
  /** <title> without brand suffix — keep to 50 chars so " | RunMyPG" fits in 60. */
  seoTitle: string;
  /** Meta description, 120–158 chars. */
  description: string;
  subtitle: string;
  tag: string;
  cardDesc: string;
  cta: string;
  upsell: { title: string; body: string };
  faqs: FreeToolFaq[];
};

export const FREE_TOOLS: FreeTool[] = [
  {
    slug: 'pg-rent-receipt-generator',
    path: '/free-tools/pg-rent-receipt-generator',
    name: 'PG Rent Receipt Generator (PDF & WhatsApp)',
    shortName: 'Rent receipt generator',
    kicker: 'Free PG rent receipt',
    seoTitle: 'Free PG Rent Receipt Generator (PDF)',
    description:
      'Make a PG or hostel rent receipt online for free. Add room, electricity charges and UPI reference, then save as PDF or share it on WhatsApp. No signup.',
    subtitle:
      'Create a clean monthly rent receipt for your PG or hostel tenant in seconds. Print or save as PDF, or share the receipt summary directly on WhatsApp.',
    tag: 'PDF + WhatsApp',
    cardDesc:
      'Monthly PG rent receipts with room number, electricity charges and UPI reference. Print, save as PDF or share on WhatsApp.',
    cta: 'Generate rent receipt →',
    upsell: {
      title: 'Stop rebuilding the month from receipts',
      body: 'In RunMyPG you generate every tenant’s monthly bill, add electricity charges and mark rent paid (UPI or cash) on web or Android — so paid vs pending is always one list.',
    },
    faqs: [
      {
        q: 'Is this PG rent receipt valid for HRA?',
        a: 'It includes the tenant name, PG address, rent period, amount, payment mode and an owner signature block, which is what most employers ask for as monthly rent proof. Check your employer’s HRA rules, since some also ask for the owner’s PAN above a rent threshold.',
      },
      {
        q: 'How do I download the receipt as PDF?',
        a: 'Click “Print / Save as PDF” and choose “Save as PDF” as the destination in your browser or phone print dialog. The receipt is generated in your browser and is not uploaded anywhere.',
      },
      {
        q: 'Can I include electricity sub-meter charges?',
        a: 'Yes. Enter the electricity amount in the Electricity Charges field and it is added to the total received. Use the free electricity bill calculator first if you need to split a room’s sub-meter reading.',
      },
    ],
  },
  {
    slug: 'pg-electricity-bill-calculator',
    path: '/free-tools/pg-electricity-bill-calculator',
    name: 'PG Electricity Sub-Meter Bill Calculator',
    shortName: 'Electricity bill calculator',
    kicker: 'Sub-meter bill splitter',
    seoTitle: 'PG Electricity Bill Calculator (Sub-Meter)',
    description:
      'Calculate a PG room’s electricity bill from sub-meter readings, split it across sharing beds, add rent and share the breakdown on WhatsApp. Free, no signup.',
    subtitle:
      'Stop arguing over room electricity bills. Enter previous and current meter readings, unit rate and sharing beds to get an instant per-tenant split ready for WhatsApp.',
    tag: 'Sub-meter splitter',
    cardDesc:
      'Enter previous and current sub-meter readings, per-unit rate and sharing beds to split a room’s electricity bill fairly.',
    cta: 'Calculate electricity bill →',
    upsell: {
      title: 'Add electricity to the monthly bill, not a side chat',
      body: 'RunMyPG lets you enter previous and current readings on a tenant’s bill (web or Android). Units × rate is added to that invoice, so the pending amount already includes electricity.',
    },
    faqs: [
      {
        q: 'How do you calculate PG electricity bill from a sub-meter?',
        a: 'Subtract the previous reading from the current reading to get units used, then multiply by the per-unit rate. Divide that total by the number of occupied beds in the room to get each tenant’s share.',
      },
      {
        q: 'What per-unit rate should a PG owner charge?',
        a: 'Most owners pass on the rate on their own electricity bill, which depends on the state tariff and slab. Use the effective rate from your latest bill so tenants can verify it.',
      },
    ],
  },
  {
    slug: 'pg-whatsapp-message-generator',
    path: '/free-tools/pg-whatsapp-message-generator',
    name: 'PG WhatsApp Rent Reminder & Notice Generator',
    shortName: 'WhatsApp message generator',
    kicker: 'WhatsApp templates',
    seoTitle: 'PG WhatsApp Rent Reminder Message Generator',
    description:
      'Polite PG rent reminders, overdue follow-ups, electricity notices and PG rules messages in English, Hinglish and Hindi. Copy or open in WhatsApp, free.',
    subtitle:
      'Pick a template in English, Hinglish or Hindi, fill in your tenant’s name and UPI ID, and send it on WhatsApp without typing from scratch.',
    tag: 'English · Hinglish · Hindi',
    cardDesc:
      'Ready-to-send WhatsApp templates for rent reminders, overdue follow-ups, electricity bills, move-out notices and PG rules.',
    cta: 'Create WhatsApp message →',
    upsell: {
      title: 'Remind from a pending list that is actually true',
      body: 'In RunMyPG every pending bill has a WhatsApp reminder button that opens a pre-filled message with that tenant’s amount. You review it and press send, on web or Android.',
    },
    faqs: [
      {
        q: 'How do I write a polite PG rent reminder on WhatsApp?',
        a: 'Mention the tenant’s name, the month, the exact amount and how to pay (UPI ID or cash), and keep the tone friendly. Send the first reminder a day or two before the due date and a firmer follow-up only after it.',
      },
      {
        q: 'Does this tool send messages automatically?',
        a: 'No. It opens WhatsApp with the message filled in, and you choose the chat and press send. Nothing is sent without you.',
      },
    ],
  },
  {
    slug: 'pg-deposit-settlement-calculator',
    path: '/free-tools/pg-deposit-settlement-calculator',
    name: 'PG Security Deposit & Move-Out Settlement Calculator',
    shortName: 'Deposit settlement calculator',
    kicker: 'Move-out settlement',
    seoTitle: 'PG Security Deposit Settlement Calculator',
    description:
      'Work out the PG security deposit refund after pending rent, electricity, notice period and damage deductions. Print a settlement slip or share on WhatsApp.',
    subtitle:
      'Avoid move-out arguments. Calculate the refundable deposit after electricity, pending rent, notice period and cleaning deductions — ready to print or share on WhatsApp.',
    tag: 'Move-out slip · PDF',
    cardDesc:
      'Calculate the refundable deposit after pending rent, electricity, notice shortfall and cleaning deductions. Printable or WhatsApp-ready.',
    cta: 'Calculate settlement →',
    upsell: {
      title: 'Keep every deposit on the tenant record',
      body: 'RunMyPG stores the security deposit with the tenant from move-in. After vacate, deposits still due for refund are listed so you can mark them refunded when the money goes back.',
    },
    faqs: [
      {
        q: 'How is a PG security deposit refund calculated?',
        a: 'Start with the deposit held, then subtract pending rent, unpaid electricity, any notice-period shortfall and agreed damage or cleaning charges. The remainder is the refund; write each deduction down so the tenant can check it.',
      },
      {
        q: 'Can a PG owner deduct the notice period from the deposit?',
        a: 'Only if your written agreement or house rules say so. Share the rule at move-in, not at move-out, to avoid disputes.',
      },
    ],
  },
  {
    slug: 'pg-admission-form-generator',
    path: '/free-tools/pg-admission-form-generator',
    name: 'PG Tenant Admission & Rules Form Generator',
    shortName: 'Admission form generator',
    kicker: 'A4 check-in form',
    seoTitle: 'PG Tenant Admission Form Generator (A4)',
    description:
      'Create a printable A4 PG or hostel admission form with photo box, guardian contact, ID details, deposit terms, house rules and signature blocks. Free tool.',
    subtitle:
      'Generate a clean A4 check-in and rules form for new PG tenants — with photo box, guardian details, deposit terms and signature blocks.',
    tag: 'A4 printable form',
    cardDesc:
      'A printable A4 check-in form with photo box, guardian contact, ID details, deposit terms, PG rules and signature blocks.',
    cta: 'Create admission form →',
    upsell: {
      title: 'Put the tenant on a bed, not in a file',
      body: 'In RunMyPG you add the tenant to an empty bed with phone, monthly rent and security deposit, so occupancy, billing and checkout all start from the same record — on web or Android.',
    },
    faqs: [
      {
        q: 'What should a PG admission form include?',
        a: 'Tenant name, phone, permanent address, ID type and number, guardian or emergency contact, room and bed, rent, deposit, move-in date and signed house rules. Keep a photo and signatures of both parties.',
      },
      {
        q: 'Does this form replace police verification?',
        a: 'No. It is a check-in record. Follow your city’s tenant or PG police-verification process separately.',
      },
    ],
  },
  {
    slug: 'pg-profit-calculator',
    path: '/free-tools/pg-profit-calculator',
    name: 'PG Profit & Break-Even Calculator',
    shortName: 'Profit calculator',
    kicker: 'PG business planner',
    seoTitle: 'PG Profit & Break-Even Calculator (India)',
    description:
      'Estimate monthly revenue, expenses, net profit and break-even occupancy for a PG or hostel in India. Adjust beds, rent, food, staff and building costs.',
    subtitle:
      'Planning a new PG or checking your margins? Adjust total beds, average rent, occupancy and monthly expenses to see net profit and the break-even point.',
    tag: 'Business & ROI',
    cardDesc:
      'Estimate monthly revenue, food, staff and building costs, net profit and break-even occupancy for your PG or hostel.',
    cta: 'Calculate PG profit →',
    upsell: {
      title: 'See real occupancy and collections, not estimates',
      body: 'RunMyPG shows occupied and empty beds, collected vs pending rent, and revenue reports with CSV export — so your profit math uses this month’s actual numbers.',
    },
    faqs: [
      {
        q: 'How do you calculate PG break-even occupancy?',
        a: 'Divide total monthly fixed costs (building rent, staff, food base, utilities) by the average rent per bed to get the beds you must fill. Divide that by total beds to get break-even occupancy as a percentage.',
      },
      {
        q: 'Is running a PG profitable in India?',
        a: 'It depends mostly on building rent, occupancy and how quickly empty beds are refilled. Use realistic occupancy (not 100%) in the calculator before signing a lease.',
      },
    ],
  },
];

export function getFreeTools(): FreeTool[] {
  return FREE_TOOLS;
}

export function getFreeTool(slug: string): FreeTool {
  const tool = FREE_TOOLS.find((t) => t.slug === slug);
  if (!tool) throw new Error(`Unknown free tool: ${slug}`);
  return tool;
}

export const FREE_TOOLS_HUB = {
  path: '/free-tools',
  seoTitle: 'Free Tools for PG & Hostel Owners in India',
  description:
    'Free tools for Indian PG and hostel owners: rent receipt PDF, electricity sub-meter splitter, WhatsApp reminders, deposit settlement and profit calculator.',
  faqs: [
    {
      q: 'Are these PG tools really free?',
      a: 'Yes. Every tool on this page is free and works without an account. The receipts, forms and messages are generated in your browser.',
    },
    {
      q: 'Do I need RunMyPG to use the free tools?',
      a: 'No. The tools work on their own. RunMyPG is the free owner console if you want beds, tenants, bills and deposits in one place on web and Android.',
    },
  ] satisfies FreeToolFaq[],
};
