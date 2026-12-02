import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import s from './tools.module.css';

export const metadata: Metadata = {
  title: 'Free Tools for PG & Hostel Owners in India — Rent Receipt, Electricity & WhatsApp',
  description:
    'Free online tools for Indian PG & hostel owners: generate PDF rent receipts, calculate room electricity sub-meter bills, and send WhatsApp rent reminders — no signup needed.',
  alternates: { canonical: `${SITE_URL}/free-tools` },
  openGraph: {
    title: 'Free Tools for PG & Hostel Owners | RunMyPG',
    description:
      'Generate PG rent receipts, split room sub-meter electricity bills, and create WhatsApp rent reminders in seconds.',
    url: `${SITE_URL}/free-tools`,
  },
};

const TOOLS = [
  {
    tag: 'Most Popular · PDF + WhatsApp',
    title: 'PG Rent Receipt Generator',
    desc: 'Create clean monthly PG rent receipts with room number, electricity charges, UPI reference, and 1-click PDF print or WhatsApp share.',
    href: '/free-tools/pg-rent-receipt-generator',
    cta: 'Generate Rent Receipt →',
  },
  {
    tag: 'Sub-Meter Splitter',
    title: 'PG Electricity Bill Calculator',
    desc: 'Enter previous & current sub-meter readings, per-unit rate, and sharing beds to split room electricity bills fairly in seconds.',
    href: '/free-tools/pg-electricity-bill-calculator',
    cta: 'Calculate Electricity Bill →',
  },
  {
    tag: 'English · Hinglish · Hindi',
    title: 'PG WhatsApp Message Generator',
    desc: 'Ready-to-send WhatsApp templates for monthly rent reminders, overdue follow-ups, electricity bills, move-out notices, and PG rules.',
    href: '/free-tools/pg-whatsapp-message-generator',
    cta: 'Create WhatsApp Message →',
  },
  {
    tag: 'Move-Out Slip · PDF',
    title: 'Security Deposit Settlement Calculator',
    desc: 'Calculate exact refundable deposit after pending rent, electricity, notice period shortfall, and cleaning deductions — printable or WhatsApp-ready.',
    href: '/free-tools/pg-deposit-settlement-calculator',
    cta: 'Calculate Settlement →',
  },
  {
    tag: 'A4 Printable Form',
    title: 'PG Tenant Admission & Rules Form',
    desc: 'Generate a printable A4 check-in form with photo box, guardian contact, ID details, deposit terms, PG rules, and signature blocks.',
    href: '/free-tools/pg-admission-form-generator',
    cta: 'Create Admission Form →',
  },
  {
    tag: 'Business & ROI',
    title: 'PG Profit & Break-Even Calculator',
    desc: 'Estimate monthly revenue, food/staff/building costs, net profit, and break-even occupancy % for your PG or hostel.',
    href: '/free-tools/pg-profit-calculator',
    cta: 'Calculate PG Profit →',
  },
];

export default function FreeToolsHubPage() {
  return (
    <MarketingFrame navScrolled>
      <main className={s.page}>
        <div className={s.container}>
          <nav className={s.breadcrumbs} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <span>Free PG Tools</span>
          </nav>

          <section className={s.hero}>
            <p className={s.kicker}>FREE OWNER UTILITIES</p>
            <h1 className={s.title}>Free Tools for Indian PG &amp; Hostel Owners</h1>
            <p className={s.subtitle}>
              No signup required. Use these quick tools right on your phone or laptop — built for PG owners managing rent receipts, sub-meters, and WhatsApp follow-ups.
            </p>
          </section>

          <section className={s.hubGrid}>
            {TOOLS.map((tool) => (
              <Link key={tool.href} href={tool.href} className={s.hubCard}>
                <div>
                  <span className={s.hubTag}>{tool.tag}</span>
                  <h2 className={s.hubCardTitle}>{tool.title}</h2>
                  <p className={s.hubCardDesc}>{tool.desc}</p>
                </div>
                <span className={s.hubCta}>{tool.cta}</span>
              </Link>
            ))}
          </section>

          <section className={s.ctaBanner}>
            <div>
              <h2 className={s.ctaBannerTitle}>Managing 15+ beds? Automate all of this in one place.</h2>
              <p className={s.ctaBannerDesc}>
                Track bed vacancies, auto-calculate monthly bills, and send 1-tap WhatsApp rent slips on RunMyPG — free to start.
              </p>
            </div>
            <Link href="/signup" className={s.btnPrimary}>
              Start Free on RunMyPG →
            </Link>
          </section>
        </div>
      </main>
    </MarketingFrame>
  );
}
