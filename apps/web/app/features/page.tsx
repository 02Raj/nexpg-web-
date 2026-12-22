import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { CtaBand } from '@/components/marketing/ConversionBlocks';
import { FeatureIcon } from '@/components/marketing/feature-icons';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { BUILT_FOR_INDIA, FEATURES_FAQS, FEATURES_HUB, FEATURE_PAGES, featurePath } from '@/content/features';
import { GEO_FEATURES } from '@/content/geo';
import { FEATURE_GROUPS, NOT_INCLUDED } from '@/content/pricing';
import { SITE_URL, breadcrumbJsonLd, faqPageJsonLd, jsonLdGraph, pageMetadata } from '@/lib/seo';
import f from './features.module.css';

export const metadata = pageMetadata({
  title: FEATURES_HUB.title,
  description: FEATURES_HUB.description,
  path: FEATURES_HUB.path,
  keywords: ['pg management software features', 'hostel management software features', 'pg app features india'],
});

export default function FeaturesPage() {
  const url = `${SITE_URL}${FEATURES_HUB.path}`;
  const webOnly = new Set(GEO_FEATURES.filter((g) => g.platforms === 'Web').map((g) => g.name));
  const jsonLd = jsonLdGraph(
    breadcrumbJsonLd([{ name: 'Features', path: FEATURES_HUB.path }]),
    {
      '@type': 'CollectionPage',
      '@id': `${url}#webpage`,
      name: FEATURES_HUB.title,
      description: FEATURES_HUB.description,
      url,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#app` },
    },
    {
      '@type': 'ItemList',
      itemListElement: FEATURE_PAGES.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.name,
        url: `${SITE_URL}${featurePath(p.slug)}`,
      })),
    },
    faqPageJsonLd(FEATURES_FAQS, `${url}#faq`),
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <MarketingFrame navScrolled>
        <main className={f.page}>
          <header className={f.hubHero}>
            <nav className={f.crumbs} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">›</span>
              <span aria-current="page">Features</span>
            </nav>
            <h1 className={f.title}>Everything it takes to run a PG, explained</h1>
            <p className={f.lead}>
              {FEATURE_PAGES.length} features for Indian PG and hostel owners, all free. Each one has its own page with
              the steps, a worked example and what it does not do.
            </p>
            <ul className={f.jump} aria-label="Jump to a group">
              {FEATURE_GROUPS.map((g) => (
                <li key={g.id}>
                  <a href={`#${g.id}`}>{g.title}</a>
                </li>
              ))}
            </ul>
          </header>

          <section className={f.india} aria-labelledby="india-title">
            <div className={f.indiaInner}>
              <h2 id="india-title" className={f.h2}>
                Built around how Indian PGs actually work
              </h2>
              <p className={f.sub}>
                Most rental software assumes one flat, one family and one bank transfer on the 1st. A PG has shared
                rooms, cash and UPI, sub-meters, a caretaker and someone always about to leave.
              </p>
              <div className={f.indiaGrid}>
                {BUILT_FOR_INDIA.map((b) => (
                  <article key={b.slug}>
                    <h3>{b.title}</h3>
                    <p>{b.body}</p>
                    <Link href={featurePath(b.slug)}>{b.link} →</Link>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {FEATURE_GROUPS.map((g) => (
            <section key={g.id} id={g.id} className={f.group} aria-labelledby={`${g.id}-title`}>
              <div className={f.groupHead}>
                <h2 id={`${g.id}-title`} className={f.h2}>
                  {g.title}
                </h2>
                <p>{g.blurb}</p>
              </div>
              <div className={f.grid}>
                {FEATURE_PAGES.filter((p) => p.group === g.id).map((p) => (
                  <Link key={p.slug} href={featurePath(p.slug)} className={f.card}>
                    <span className={f.icon}>
                      <FeatureIcon slug={p.slug} />
                    </span>
                    <h3>{p.name}</h3>
                    <p>{p.card}</p>
                    <span className={f.more}>
                      How it works →{webOnly.has(p.name) ? <small>Web only</small> : null}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ))}

          <section className={f.section} aria-labelledby="not-title">
            <h2 id="not-title" className={f.h2}>
              What RunMyPG does not do
            </h2>
            <div className={f.nots}>
              {NOT_INCLUDED.map((n) => (
                <div key={n.title}>
                  <h3>{n.title}</h3>
                  <p>{n.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className={f.section} id="faq" aria-labelledby="faq-title">
            <h2 id="faq-title" className={f.h2}>
              Questions about features
            </h2>
            <div className={f.faqs}>
              {FEATURES_FAQS.map((q) => (
                <details key={q.q}>
                  <summary>{q.q}</summary>
                  <p>{q.a}</p>
                </details>
              ))}
            </div>
          </section>
        </main>
        <CtaBand
          title="Try it with one building."
          body="Add your rooms and beds, check in your tenants and create this month’s bills. Free, no card."
        />
      </MarketingFrame>
    </>
  );
}
