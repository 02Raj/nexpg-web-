import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { CtaBand, FaqList } from '@/components/marketing/ConversionBlocks';
import { FREE_TOOLS, FREE_TOOLS_HUB } from '@/content/free-tools';
import { SITE_URL, breadcrumbJsonLd, faqPageJsonLd, jsonLdGraph, pageMetadata } from '@/lib/seo';
import s from './tools.module.css';

export const metadata = pageMetadata({
  title: FREE_TOOLS_HUB.seoTitle,
  description: FREE_TOOLS_HUB.description,
  path: FREE_TOOLS_HUB.path,
  keywords: [
    'free pg tools',
    'pg rent receipt generator',
    'pg electricity bill calculator',
    'pg whatsapp rent reminder',
    'pg deposit settlement calculator',
    'pg admission form',
    'pg profit calculator',
  ],
});

export default function FreeToolsHubPage() {
  const url = `${SITE_URL}${FREE_TOOLS_HUB.path}`;
  const jsonLd = jsonLdGraph(
    breadcrumbJsonLd([{ name: 'Free PG Tools', path: FREE_TOOLS_HUB.path }]),
    {
      '@type': 'CollectionPage',
      '@id': `${url}#collection`,
      name: FREE_TOOLS_HUB.seoTitle,
      description: FREE_TOOLS_HUB.description,
      url,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: FREE_TOOLS.map((tool, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: tool.name,
          url: `${SITE_URL}${tool.path}`,
        })),
      },
    },
    faqPageJsonLd(FREE_TOOLS_HUB.faqs),
  );

  return (
    <MarketingFrame navScrolled>
      <JsonLd data={jsonLd} />
      <main className={s.page}>
        <div className={s.container}>
          <nav className={s.breadcrumbs} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Free PG Tools</span>
          </nav>

          <section className={s.hero}>
            <p className={s.kicker}>Free owner utilities</p>
            <h1 className={s.title}>Free Tools for Indian PG &amp; Hostel Owners</h1>
            <p className={s.subtitle}>
              No signup required. Use these tools on your phone or laptop for rent receipts, electricity sub-meter
              splits, WhatsApp follow-ups, deposit settlements, admission forms and profit planning.
            </p>
          </section>

          <section className={s.hubGrid} aria-label="Free tools">
            {FREE_TOOLS.map((tool) => (
              <Link key={tool.slug} href={tool.path} className={s.hubCard}>
                <div>
                  <span className={s.hubTag}>{tool.tag}</span>
                  <h2 className={s.hubCardTitle}>{tool.shortName}</h2>
                  <p className={s.hubCardDesc}>{tool.cardDesc}</p>
                </div>
                <span className={s.hubCta}>{tool.cta}</span>
              </Link>
            ))}
          </section>
        </div>
      </main>
      <FaqList faqs={FREE_TOOLS_HUB.faqs} headingId="tools-faq" title="About these free tools" />
      <CtaBand
        title="Doing this every month? Put it in one place."
        body="RunMyPG generates monthly bills, adds electricity, keeps deposits on the tenant and opens WhatsApp reminders for pending rent — on web and Android, free in beta."
      />
    </MarketingFrame>
  );
}
