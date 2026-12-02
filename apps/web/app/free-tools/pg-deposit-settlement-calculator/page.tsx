import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import s from '../tools.module.css';
import { DepositSettlementClient } from './DepositSettlementClient';

export const metadata: Metadata = {
  title: 'PG Security Deposit & Move-Out Settlement Calculator — Free India',
  description:
    'Calculate final PG security deposit refund after pending rent, electricity, notice period, and damage deductions. Print PDF settlement slip or share on WhatsApp.',
  alternates: { canonical: `${SITE_URL}/free-tools/pg-deposit-settlement-calculator` },
  openGraph: {
    title: 'PG Security Deposit Settlement Calculator | RunMyPG',
    description:
      'Generate transparent PG move-out deposit settlement slips with deductions and 1-click WhatsApp sharing.',
    url: `${SITE_URL}/free-tools/pg-deposit-settlement-calculator`,
  },
};

export default function PgDepositSettlementPage() {
  return (
    <MarketingFrame navScrolled>
      <main className={s.page}>
        <div className={s.container}>
          <nav className={`${s.breadcrumbs} ${s.noPrint}`} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/free-tools">Free PG Tools</Link>
            <span>/</span>
            <span>Deposit Settlement Calculator</span>
          </nav>

          <section className={`${s.hero} ${s.noPrint}`}>
            <p className={s.kicker}>MOVE-OUT SETTLEMENT</p>
            <h1 className={s.title}>PG Security Deposit &amp; Move-Out Settlement Calculator</h1>
            <p className={s.subtitle}>
              Avoid move-out arguments. Calculate the exact refundable deposit after electricity, pending rent, notice period, and cleaning deductions — ready to print or share on WhatsApp.
            </p>
          </section>

          <DepositSettlementClient />

          <section className={`${s.ctaBanner} ${s.noPrint}`}>
            <div>
              <h2 className={s.ctaBannerTitle}>Track every tenant&apos;s security deposit &amp; vacate status</h2>
              <p className={s.ctaBannerDesc}>
                RunMyPG records deposits at check-in, tracks move-out notices, and marks refunds settled in 1 click.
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
