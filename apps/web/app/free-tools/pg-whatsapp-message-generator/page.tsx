import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { SITE_URL } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import s from '../tools.module.css';
import { WhatsappMessageClient } from './WhatsappMessageClient';

export const metadata: Metadata = {
  title: 'PG WhatsApp Rent Reminder & Notice Message Generator — Free',
  description:
    'Generate polite PG rent due reminders, overdue follow-ups, electricity bill notices, and PG rules messages in English, Hinglish, and Hindi. 1-click WhatsApp send.',
  alternates: { canonical: `${SITE_URL}/free-tools/pg-whatsapp-message-generator` },
  openGraph: {
    title: 'PG WhatsApp Rent Reminder Generator | RunMyPG',
    description:
      'Copy or send polite PG rent reminders and notices on WhatsApp in English, Hinglish, and Hindi.',
    url: `${SITE_URL}/free-tools/pg-whatsapp-message-generator`,
  },
};

export default function PgWhatsappMessageGeneratorPage() {
  return (
    <MarketingFrame navScrolled>
      <main className={s.page}>
        <div className={s.container}>
          <nav className={s.breadcrumbs} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span>/</span>
            <Link href="/free-tools">Free PG Tools</Link>
            <span>/</span>
            <span>WhatsApp Message Generator</span>
          </nav>

          <section className={s.hero}>
            <p className={s.kicker}>1-TAP WHATSAPP TEMPLATES</p>
            <h1 className={s.title}>PG WhatsApp Rent Reminder &amp; Notice Generator</h1>
            <p className={s.subtitle}>
              Pick a template in English, Hinglish, or Hindi, fill in your tenant&apos;s name and UPI ID, and send it directly on WhatsApp without typing from scratch.
            </p>
          </section>

          <WhatsappMessageClient />

          <section className={s.ctaBanner}>
            <div>
              <h2 className={s.ctaBannerTitle}>Send rent reminders to all pending tenants in 1 tap</h2>
              <p className={s.ctaBannerDesc}>
                RunMyPG automatically tracks unpaid beds and pre-fills WhatsApp reminders with exact rent + electricity dues.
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
