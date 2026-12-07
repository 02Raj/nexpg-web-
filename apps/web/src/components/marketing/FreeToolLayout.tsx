import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { FreeToolsStrip, PrimaryCtas } from '@/components/marketing/ConversionBlocks';
import type { FreeTool } from '@/content/free-tools';
import { SITE_URL, breadcrumbJsonLd, faqPageJsonLd, jsonLdGraph, pageMetadata } from '@/lib/seo';
import s from '../../../app/free-tools/tools.module.css';

export function freeToolMetadata(tool: FreeTool, keywords?: string[]) {
  return pageMetadata({ title: tool.seoTitle, description: tool.description, path: tool.path, keywords });
}

export function FreeToolLayout({ tool, children }: { tool: FreeTool; children: React.ReactNode }) {
  const url = `${SITE_URL}${tool.path}`;
  const jsonLd = jsonLdGraph(
    breadcrumbJsonLd([
      { name: 'Free PG Tools', path: '/free-tools' },
      { name: tool.shortName, path: tool.path },
    ]),
    {
      '@type': 'WebApplication',
      '@id': `${url}#tool`,
      name: tool.name,
      description: tool.description,
      url,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (web browser)',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      inLanguage: 'en-IN',
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    faqPageJsonLd(tool.faqs),
  );

  return (
    <MarketingFrame navScrolled>
      <JsonLd data={jsonLd} />
      <main className={s.page}>
        <div className={s.container}>
          <nav className={`${s.breadcrumbs} ${s.noPrint}`} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href="/free-tools">Free PG Tools</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{tool.shortName}</span>
          </nav>

          <section className={`${s.hero} ${s.noPrint}`}>
            <p className={s.kicker}>{tool.kicker}</p>
            <h1 className={s.title}>{tool.name}</h1>
            <p className={s.subtitle}>{tool.subtitle}</p>
          </section>

          {children}

          <section className={`${s.ctaBanner} ${s.noPrint}`}>
            <div>
              <h2 className={s.ctaBannerTitle}>{tool.upsell.title}</h2>
              <p className={s.ctaBannerDesc}>{tool.upsell.body}</p>
            </div>
            <PrimaryCtas showTools={false} />
          </section>

          <section className={`${s.faqSection} ${s.noPrint}`} aria-labelledby="tool-faq">
            <h2 id="tool-faq" className={s.faqTitle}>
              Frequently asked questions
            </h2>
            <div className={s.faqGrid}>
              {tool.faqs.map((faq) => (
                <div key={faq.q} className={s.faqCard}>
                  <h3 className={s.faqQ}>{faq.q}</h3>
                  <p className={s.faqA}>{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <div className={s.noPrint}>
        <FreeToolsStrip
          excludeSlug={tool.slug}
          title="More free tools for PG owners"
          headingId="more-tools-heading"
          alt
        />
      </div>
    </MarketingFrame>
  );
}
