import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import {
  CtaBand,
  ExcelComparison,
  FreeToolsStrip,
  PlatformSync,
} from '@/components/marketing/ConversionBlocks';
import { getBlogPost } from '@/content/blog';
import { getCityGuide } from '@/content/cities';
import { FEATURE_PAGES, featurePath } from '@/content/features';
import { getSolutionPages, type SolutionPage } from '@/content/solutions';
import { SITE_URL, breadcrumbJsonLd, faqPageJsonLd, jsonLdGraph } from '@/lib/seo';
import c from '../../../app/cities/cities.module.css';

export function SolutionLanding({ page }: { page: SolutionPage }) {
  const url = `${SITE_URL}${page.path}`;
  const relatedPosts = page.relatedBlog
    .map((slug) => getBlogPost(slug))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const relatedCities = page.relatedCities
    .map((slug) => getCityGuide(slug))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const siblings = getSolutionPages().filter((p) => p.slug !== page.slug);
  const features = FEATURE_PAGES.filter((f) => f.solution === page.path);
  const faqs = [{ q: page.question, a: page.answer }, ...page.faqs];

  const jsonLd = jsonLdGraph(
    breadcrumbJsonLd([{ name: page.h1, path: page.path }]),
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      name: page.title,
      description: page.description,
      url,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#app` },
    },
    faqPageJsonLd(faqs),
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <MarketingFrame navScrolled>
        <main>
          <div className={c.page}>
            <nav className={c.crumb} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              {' / '}
              <span aria-current="page">{page.kicker}</span>
            </nav>
            <article className={c.body}>
              <p className={c.kicker}>{page.kicker}</p>
              <h1 className={c.title}>{page.h1}</h1>
              <p className={c.lead}>{page.lead}</p>
              <div className={c.ctas}>
                <Link href="/signup" className={c.primary}>
                  Start free — no card
                </Link>
                <Link href="/download" prefetch={false} className={c.android}>
                  Get the Android app
                </Link>
                <Link href="/free-tools" className={c.secondary}>
                  Free PG tools
                </Link>
              </div>

              <section className={c.answer} aria-labelledby="direct-answer">
                <h2 id="direct-answer">{page.question}</h2>
                <p>{page.answer}</p>
              </section>

              {page.sections.map((section) => (
                <section key={section.heading}>
                  <h2>{section.heading}</h2>
                  <p>{section.body}</p>
                  {section.bullets ? (
                    <ul className={c.bullets}>
                      {section.bullets.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                </section>
              ))}

              <section className={c.faqs} aria-labelledby="solution-faq">
                <h2 id="solution-faq">Frequently asked questions</h2>
                {page.faqs.map((faq) => (
                  <div key={faq.q} className={c.faq}>
                    <h3>{faq.q}</h3>
                    <p>{faq.a}</p>
                  </div>
                ))}
              </section>

              <p className={c.relatedLabel}>Features in detail</p>
              <div className={c.related}>
                {features.map((f) => (
                  <Link key={f.slug} href={featurePath(f.slug)}>
                    {f.name}
                  </Link>
                ))}
                <Link href="/features">All features</Link>
              </div>

              {relatedPosts.length > 0 ? (
                <>
                  <p className={c.relatedLabel}>Owner guides</p>
                  <div className={c.related}>
                    {relatedPosts.map((post) => (
                      <Link key={post.slug} href={`/blog/${post.slug}`}>
                        {post.title}
                      </Link>
                    ))}
                  </div>
                </>
              ) : null}

              <p className={c.relatedLabel}>Related solutions</p>
              <div className={c.related}>
                {siblings.map((p) => (
                  <Link key={p.slug} href={p.path}>
                    {p.h1}
                  </Link>
                ))}
                <Link href="/trackmypg-alternative">TrackMyPG alternative</Link>
              </div>

              {relatedCities.length > 0 ? (
                <>
                  <p className={c.relatedLabel}>City guides</p>
                  <div className={c.related}>
                    {relatedCities.map((city) => (
                      <Link key={city.slug} href={`/cities/${city.slug}`}>
                        PG software in {city.name}
                      </Link>
                    ))}
                    <Link href="/cities">All cities</Link>
                  </div>
                </>
              ) : null}
            </article>
          </div>

          <PlatformSync headingId="solution-sync-heading" />
          <ExcelComparison headingId="solution-excel-heading" alt />
          <FreeToolsStrip
            slugs={page.relatedTools}
            title="Free tools for this job"
            headingId="solution-tools-heading"
          />
          <CtaBand />
        </main>
      </MarketingFrame>
    </>
  );
}
