import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { CtaBand, FreeToolsStrip, PlatformSync } from '@/components/marketing/ConversionBlocks';
import { getCityGuide, getCityGuides, getCityFaqs } from '@/content/cities';
import { pageMetadata, SITE_URL } from '@/lib/seo';
import c from '../cities.module.css';

type Params = { slug: string };

export function generateStaticParams() {
  return getCityGuides().map((city) => ({ slug: city.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const city = getCityGuide(slug);
  if (!city) return {};
  return pageMetadata({
    title: city.title,
    description: city.description,
    path: `/cities/${city.slug}`,
    keywords: [
      `PG management software ${city.name}`,
      `PG software ${city.name}`,
      `hostel management software ${city.name}`,
      `PG occupancy ${city.name}`,
    ],
  });
}

export default async function CityGuidePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const city = getCityGuide(slug);
  if (!city) notFound();

  const url = `${SITE_URL}/cities/${city.slug}`;
  const related = city.related
    .map((s) => getCityGuide(s))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));
  const faqs = getCityFaqs(city);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Cities', item: `${SITE_URL}/cities` },
          { '@type': 'ListItem', position: 3, name: city.name, item: url },
        ],
      },
      {
        '@type': 'WebPage',
        name: city.title,
        description: city.description,
        url,
        about: { '@type': 'City', name: city.name },
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            q: `Is there free PG management software for ${city.name} owners?`,
            a: `Yes. RunMyPG is free PG and hostel management software that ${city.name} owners use to track beds, tenants, monthly rent, electricity and security deposits on web and Android, with no credit card during beta.`,
          },
          ...faqs,
        ].map((faq) => ({
          '@type': 'Question',
          name: faq.q,
          acceptedAnswer: { '@type': 'Answer', text: faq.a },
        })),
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <MarketingFrame navScrolled>
        <div className={c.page}>
          <p className={c.crumb}>
            <Link href="/">Home</Link>
            {' / '}
            <Link href="/cities">Cities</Link>
            {' / '}
            {city.name}
          </p>
          <article className={c.body}>
            <p className={c.kicker}>
              {city.state} · PG owners
            </p>
            <h1 className={c.title}>{city.title}</h1>
            <p className={c.lead}>{city.intro}</p>
            <div className={c.ctas}>
              <Link href="/signup" className={c.primary}>
                Get started free
              </Link>
              <Link href="/download" prefetch={false} className={c.android}>
                Get the Android app
              </Link>
              <Link href="/free-tools" className={c.secondary}>
                Free PG tools
              </Link>
            </div>

            <section className={c.answer} aria-labelledby="city-answer">
              <h2 id="city-answer">Is there free PG management software for {city.name} owners?</h2>
              <p>
                Yes. RunMyPG is free PG and hostel management software that {city.name} owners use to track beds,
                tenants, monthly rent, electricity and security deposits on web and Android, with no credit card during
                beta.
              </p>
            </section>

            <p>{city.landscape}</p>

            <p className={c.kicker} style={{ marginTop: 28 }}>
              Local pockets
            </p>
            <div className={c.pockets}>
              {city.pockets.map((p) => (
                <span key={p.name} className={c.chip} title={p.note}>
                  {p.name}
                </span>
              ))}
            </div>
            <ul style={{ margin: '0 0 28px', paddingLeft: 18, color: 'var(--ink-muted)', lineHeight: 1.6 }}>
              {city.pockets.map((p) => (
                <li key={p.name}>
                  <strong style={{ color: 'var(--ink)' }}>{p.name}.</strong> {p.note}
                </li>
              ))}
            </ul>

            <div className={c.split}>
              <div className={c.pane}>
                <h2>At the gate</h2>
                <p>{city.onSite}</p>
              </div>
              <div className={c.pane}>
                <h2>At the desk</h2>
                <p>{city.atDesk}</p>
              </div>
            </div>

            <p>
              RunMyPG is the same product in every city: bed occupancy, tenants, monthly rent, deposits,
              web plus Android, free in beta. {city.name} is how owners here actually move — not a hotel
              checklist pasted onto a map.
            </p>

            <div className={c.faqs}>
              <h2>Frequently asked questions</h2>
              {faqs.map((faq) => (
                <div key={faq.q} className={c.faq}>
                  <h3>{faq.q}</h3>
                  <p>{faq.a}</p>
                </div>
              ))}
            </div>

            <p className={c.kicker}>Owner software</p>
            <div className={c.related}>
              <Link href="/pg-management-software">PG management software</Link>
              <Link href="/hostel-management-software">Hostel software</Link>
              <Link href="/pg-rent-collection-software">Rent collection</Link>
              <Link href="/tenant-management-software">Tenant management</Link>
              <Link href="/room-and-bed-management">Rooms &amp; beds</Link>
            </div>

            {related.length > 0 ? (
              <>
                <p className={c.kicker}>Nearby guides</p>
                <div className={c.related}>
                  {related.map((r) => (
                    <Link key={r.slug} href={`/cities/${r.slug}`}>
                      {r.name}
                    </Link>
                  ))}
                </div>
              </>
            ) : null}

            <p>
              Questions? Email{' '}
              <Link href="/contact">contact@runmypg.in</Link>.
            </p>
          </article>
        </div>
        <PlatformSync headingId="city-sync-heading" />
        <FreeToolsStrip
          slugs={['pg-rent-receipt-generator', 'pg-electricity-bill-calculator', 'pg-whatsapp-message-generator']}
          headingId="city-tools-heading"
          alt
        />
        <CtaBand title={`Run your ${city.name} PG from one list.`} />
      </MarketingFrame>
    </>
  );
}
