import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import s from '../tools.module.css';
import { RentReceiptClient } from './RentReceiptClient';

export const metadata: Metadata = {
  title: 'Free PG Rent Receipt Generator (PDF & WhatsApp) — India',
  description:
    'Generate professional PG & hostel rent receipts online for free. Add room number, electricity charges, UPI reference, print/save PDF or share directly on WhatsApp.',
  alternates: { canonical: `${SITE_URL}/free-tools/pg-rent-receipt-generator` },
  openGraph: {
    title: 'Free PG Rent Receipt Generator (PDF & WhatsApp) | RunMyPG',
    description:
      'Create monthly PG rent receipts with electricity & UPI details in 10 seconds. Download PDF or share on WhatsApp.',
    url: `${SITE_URL}/free-tools/pg-rent-receipt-generator`,
  },
};

export default function PgRentReceiptGeneratorPage() {
  return (
    <MarketingFrame navScrolled>
      <main className={s.page}>
        <div className={s.container}>
          <nav className={`${s.breadcrumbs} ${s.noPrint}`} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/free-tools">Free PG Tools</Link>
            <span>/</span>
            <span>PG Rent Receipt Generator</span>
          </nav>

          <section className={`${s.hero} ${s.noPrint}`}>
            <p className={s.kicker}>FREE PG RENT RECEIPT</p>
            <h1 className={s.title}>PG Rent Receipt Generator (PDF &amp; WhatsApp)</h1>
            <p className={s.subtitle}>
              Create a clean monthly rent receipt for your PG or hostel tenant in seconds. Print or save as PDF, or share the receipt summary directly on WhatsApp.
            </p>
          </section>

          <RentReceiptClient />

          <section className={`${s.ctaBanner} ${s.noPrint}`}>
            <div>
              <h2 className={s.ctaBannerTitle}>Want monthly receipts sent automatically on WhatsApp?</h2>
              <p className={s.ctaBannerDesc}>
                Mark rent paid on RunMyPG and send receipts to tenants in 1 tap — plus track pending dues and deposits.
              </p>
            </div>
            <Link href="/signup" className={s.btnPrimary}>
              Try RunMyPG Free →
            </Link>
          </section>

          <section className={`${s.faqSection} ${s.noPrint}`}>
            <h2 className={s.faqTitle}>Frequently Asked Questions</h2>
            <div className={s.faqGrid}>
              <div className={s.faqCard}>
                <h3 className={s.faqQ}>Is this PG rent receipt valid for HRA?</h3>
                <p className={s.faqA}>
                  Yes, it includes the tenant name, PG address, rent period, amount paid, payment mode, and owner signature block needed for standard monthly rent proof.
                </p>
              </div>
              <div className={s.faqCard}>
                <h3 className={s.faqQ}>How do I download the receipt as PDF?</h3>
                <p className={s.faqA}>
                  Click &ldquo;Print / Save as PDF&rdquo; and choose &ldquo;Save as PDF&rdquo; as the destination in your browser or phone print dialog.
                </p>
              </div>
              <div className={s.faqCard}>
                <h3 className={s.faqQ}>Can I include electricity sub-meter charges?</h3>
                <p className={s.faqA}>
                  Yes, enter the electricity amount in the Electricity Charges field and it is automatically added to the total received amount.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
    </MarketingFrame>
  );
}
