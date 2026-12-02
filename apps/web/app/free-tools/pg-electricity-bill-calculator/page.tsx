import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import s from '../tools.module.css';
import { ElectricityCalculatorClient } from './ElectricityCalculatorClient';

export const metadata: Metadata = {
  title: 'PG Electricity Sub-Meter Bill Calculator & Splitter — Free India',
  description:
    'Calculate PG room electricity bills from sub-meter readings, split equally across 2 or 3 sharing beds, add monthly rent, and share the breakdown on WhatsApp.',
  alternates: { canonical: `${SITE_URL}/free-tools/pg-electricity-bill-calculator` },
  openGraph: {
    title: 'PG Electricity Sub-Meter Bill Calculator | RunMyPG',
    description:
      'Split room sub-meter electricity units across sharing beds and send clear WhatsApp bill breakdowns.',
    url: `${SITE_URL}/free-tools/pg-electricity-bill-calculator`,
  },
};

export default function PgElectricityCalculatorPage() {
  return (
    <MarketingFrame navScrolled>
      <main className={s.page}>
        <div className={s.container}>
          <nav className={s.breadcrumbs} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/free-tools">Free PG Tools</Link>
            <span>/</span>
            <span>PG Electricity Bill Calculator</span>
          </nav>

          <section className={s.hero}>
            <p className={s.kicker}>SUB-METER BILL SPLITTER</p>
            <h1 className={s.title}>PG Electricity Sub-Meter Bill Calculator</h1>
            <p className={s.subtitle}>
              Stop arguing over room electricity bills. Enter previous and current meter readings, unit rate, and sharing beds to get an instant per-tenant split ready for WhatsApp.
            </p>
          </section>

          <ElectricityCalculatorClient />

          <section className={s.ctaBanner}>
            <div>
              <h2 className={s.ctaBannerTitle}>Track sub-meter bills for every room automatically</h2>
              <p className={s.ctaBannerDesc}>
                RunMyPG records room meter readings, adds electricity to monthly invoices, and tracks who paid.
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
