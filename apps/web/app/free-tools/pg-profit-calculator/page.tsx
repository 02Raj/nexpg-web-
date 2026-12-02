import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import s from '../tools.module.css';
import { ProfitCalculatorClient } from './ProfitCalculatorClient';

export const metadata: Metadata = {
  title: 'PG Profit & Break-Even Calculator (India) — Monthly ROI Estimator',
  description:
    'Calculate monthly net profit, expenses, and break-even occupancy for starting or running a PG / hostel in India. Compare building rent, food, and staff costs vs beds.',
  alternates: { canonical: `${SITE_URL}/free-tools/pg-profit-calculator` },
  openGraph: {
    title: 'PG Profit & Break-Even Calculator | RunMyPG',
    description:
      'Estimate PG monthly revenue, expenses, net profit, and break-even beds in seconds.',
    url: `${SITE_URL}/free-tools/pg-profit-calculator`,
  },
};

export default function PgProfitCalculatorPage() {
  return (
    <MarketingFrame navScrolled>
      <main className={s.page}>
        <div className={s.container}>
          <nav className={s.breadcrumbs} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/free-tools">Free PG Tools</Link>
            <span>/</span>
            <span>PG Profit Calculator</span>
          </nav>

          <section className={s.hero}>
            <p className={s.kicker}>PG BUSINESS PLANNER</p>
            <h1 className={s.title}>PG Profit &amp; Break-Even Calculator</h1>
            <p className={s.subtitle}>
              Planning a new PG or checking your current margins? Adjust total beds, average rent, occupancy %, and monthly expenses to see your net profit and break-even point.
            </p>
          </section>

          <ProfitCalculatorClient />

          <section className={s.ctaBanner}>
            <div>
              <h2 className={s.ctaBannerTitle}>Never let vacant beds or unpaid rent eat your PG profit</h2>
              <p className={s.ctaBannerDesc}>
                Track occupancy, pending rent, and monthly collections across every room on RunMyPG — free to start.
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
