import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Check, Info } from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { CtaBand, FreeToolsStrip } from '@/components/marketing/ConversionBlocks';
import { FeatureIcon } from '@/components/marketing/feature-icons';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { getBlogPost } from '@/content/blog';
import { FEATURE_PAGES, featurePath, getFeaturePage } from '@/content/features';
import { GEO_FEATURES } from '@/content/geo';
import { getSolutionPages } from '@/content/solutions';
import { SITE_URL, breadcrumbJsonLd, faqPageJsonLd, jsonLdGraph, pageMetadata } from '@/lib/seo';
import f from '../features.module.css';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return FEATURE_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const page = getFeaturePage((await params).slug);
  if (!page) return {};
  return pageMetadata({ title: page.title, description: page.description, path: featurePath(page.slug) });
}

export default async function FeatureDetailPage({ params }: Props) {
  const page = getFeaturePage((await params).slug);
  if (!page) notFound();

  const path = featurePath(page.slug);
  const url = `${SITE_URL}${path}`;
  const platforms = GEO_FEATURES.find((g) => g.name === page.name)?.platforms ?? 'Web';
  const related = page.related.map(getFeaturePage).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const posts = page.blog.map(getBlogPost).filter((x): x is NonNullable<typeof x> => Boolean(x));
  const solution = getSolutionPages().find((x) => x.path === page.solution);

  const jsonLd = jsonLdGraph(
    breadcrumbJsonLd([
      { name: 'Features', path: '/features' },
      { name: page.name, path },
    ]),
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
    faqPageJsonLd([{ q: page.question, a: page.answer }, ...page.faqs], `${url}#faq`),
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <MarketingFrame navScrolled>
        <main className={f.page}>
          <header className={f.hero}>
            <div>
              <nav className={`${f.crumbs} ${f.crumbsLeft}`} aria-label="Breadcrumb">
                <Link href="/">Home</Link>
                <span aria-hidden="true">›</span>
                <Link href="/features">Features</Link>
                <span aria-hidden="true">›</span>
                <span aria-current="page">{page.name}</span>
              </nav>
              <h1 className={f.title}>{page.h1}</h1>
              <p className={f.lead}>{page.lead}</p>
              <div className={f.ctas}>
                <Link href="/signup" className={f.primary}>
                  Start free
                </Link>
                <Link href="/demo" className={f.secondary}>
                  Try the live demo
                </Link>
              </div>
              <p className={f.facts}>Free · No card · {platforms === 'Web' ? 'On the website' : 'Web and Android'}</p>
            </div>

            <figure className={f.preview}>
              <figcaption>
                <span className={f.icon}>
                  <FeatureIcon slug={page.slug} />
                </span>
                <strong>{page.preview.title}</strong>
                <small>Example</small>
              </figcaption>
              <dl>
                {page.preview.rows.map((r) => (
                  <div key={r.label}>
                    <dt>{r.label}</dt>
                    <dd className={r.tone ? f[r.tone] : undefined}>{r.value}</dd>
                  </div>
                ))}
              </dl>
              <p>{page.preview.foot}</p>
            </figure>
          </header>

          <section className={f.answer} aria-labelledby="answer-title">
            <h2 id="answer-title">{page.question}</h2>
            <p>{page.answer}</p>
          </section>

          <section className={`${f.section} ${f.split}`} aria-labelledby="problem-title">
            <div>
              <h2 id="problem-title" className={f.h2}>
                {page.problem.heading}
              </h2>
              <p className={f.sub}>{page.problem.body}</p>
            </div>
            <ul className={f.pains}>
              {page.problem.points.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>

          <section className={f.section} aria-labelledby="what-title">
            <h2 id="what-title" className={f.h2}>
              What you can do
            </h2>
            <div className={f.caps}>
              {page.capabilities.map((x) => (
                <article key={x.title}>
                  <h3>
                    <Check size={18} aria-hidden="true" /> {x.title}
                  </h3>
                  <p>{x.body}</p>
                </article>
              ))}
            </div>
          </section>

          <section className={`${f.section} ${f.split}`} aria-labelledby="how-title">
            <div>
              <h2 id="how-title" className={f.h2}>
                How it works
              </h2>
              <ol className={f.steps}>
                {page.steps.map((x) => (
                  <li key={x.title}>
                    <h3>{x.title}</h3>
                    <p>{x.body}</p>
                  </li>
                ))}
              </ol>
            </div>
            <aside className={f.example} aria-labelledby="example-title">
              <h2 id="example-title">{page.example.heading}</h2>
              <p>{page.example.body}</p>
            </aside>
          </section>

          <section className={f.section} aria-labelledby="compare-title">
            <h2 id="compare-title" className={f.h2}>
              Register or Excel, compared with RunMyPG
            </h2>
            <div className={f.tableWrap} tabIndex={0} role="region" aria-labelledby="compare-title">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Task</th>
                    <th scope="col">Register or Excel</th>
                    <th scope="col">RunMyPG</th>
                  </tr>
                </thead>
                <tbody>
                  {page.compare.map((r) => (
                    <tr key={r.task}>
                      <th scope="row">{r.task}</th>
                      <td>{r.manual}</td>
                      <td>{r.runmypg}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={f.limit}>
              <Info size={18} aria-hidden="true" />
              <span>
                <strong>Good to know.</strong> {page.limit}
              </span>
            </p>
          </section>

          <section className={f.section} id="faq" aria-labelledby="faq-title">
            <h2 id="faq-title" className={f.h2}>
              Common questions
            </h2>
            <div className={f.faqs}>
              {page.faqs.map((q) => (
                <details key={q.q}>
                  <summary>{q.q}</summary>
                  <p>{q.a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className={f.section} aria-labelledby="related-title">
            <h2 id="related-title" className={f.h2}>
              Works well with
            </h2>
            <div className={`${f.grid} ${f.gridFour}`}>
              {related.map((p) => (
                <Link key={p.slug} href={featurePath(p.slug)} className={f.card}>
                  <span className={f.icon}>
                    <FeatureIcon slug={p.slug} />
                  </span>
                  <h3>{p.name}</h3>
                  <p>{p.card}</p>
                </Link>
              ))}
            </div>
            <ul className={f.reading} aria-label="Further reading">
              {posts.map((post) => (
                <li key={post.slug}>
                  <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                </li>
              ))}
              {solution ? (
                <li>
                  <Link href={solution.path}>{solution.h1}</Link>
                </li>
              ) : null}
              <li>
                <Link href="/features">All RunMyPG features</Link>
              </li>
            </ul>
          </section>
        </main>
        <FreeToolsStrip slugs={[page.tool]} title="Free tool for this job" headingId="feature-tools-heading" />
        <CtaBand />
      </MarketingFrame>
    </>
  );
}
