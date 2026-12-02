import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import s from '../tools.module.css';
import { AdmissionFormClient } from './AdmissionFormClient';

export const metadata: Metadata = {
  title: 'PG Tenant Admission & Rules Form Generator (A4 Print PDF) — Free',
  description:
    'Create and print an A4 PG / hostel tenant admission form with photo box, guardian contact, ID details, security deposit terms, rules, and signature blocks.',
  alternates: { canonical: `${SITE_URL}/free-tools/pg-admission-form-generator` },
  openGraph: {
    title: 'PG Admission & Rules Form Generator | RunMyPG',
    description:
      'Printable A4 PG tenant check-in form with rules, deposit terms, and guardian details.',
    url: `${SITE_URL}/free-tools/pg-admission-form-generator`,
  },
};

export default function PgAdmissionFormPage() {
  return (
    <MarketingFrame navScrolled>
      <main className={s.page}>
        <div className={s.container}>
          <nav className={`${s.breadcrumbs} ${s.noPrint}`} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/free-tools">Free PG Tools</Link>
            <span>/</span>
            <span>PG Admission Form Generator</span>
          </nav>

          <section className={`${s.hero} ${s.noPrint}`}>
            <p className={s.kicker}>A4 CHECK-IN FORM</p>
            <h1 className={s.title}>PG Tenant Admission &amp; Rules Form Generator</h1>
            <p className={s.subtitle}>
              Generate a clean A4 check-in &amp; rules agreement form for new PG tenants — complete with photo box, guardian details, deposit terms, and signature blocks.
            </p>
          </section>

          <AdmissionFormClient />

          <section className={`${s.ctaBanner} ${s.noPrint}`}>
            <div>
              <h2 className={s.ctaBannerTitle}>Store every tenant&apos;s room, deposit &amp; check-in digitally</h2>
              <p className={s.ctaBannerDesc}>
                Skip paper files — check in tenants in 30 seconds on RunMyPG Web or Android App.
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
