import Link from 'next/link';
import { JsonLd } from '@/components/JsonLd';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import {
  CtaBand,
  ExcelComparison,
  FreeToolsStrip,
  PlatformSync,
  WorkflowSteps,
} from '@/components/marketing/ConversionBlocks';
import { SITE_URL, breadcrumbJsonLd, faqPageJsonLd, jsonLdGraph, pageMetadata } from '@/lib/seo';
import c from '../cities/cities.module.css';
import t from '@/components/marketing/conversion.module.css';

const PATH = '/trackmypg-alternative';
const TITLE = 'TrackMyPG Alternative: Free PG Management App';
const DESCRIPTION =
  'Comparing TrackMyPG alternatives? See what to check in PG software and how RunMyPG handles beds, rent, electricity and deposits on web and Android, free.';

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH,
  keywords: [
    'trackmypg alternative',
    'track my pg alternative',
    'trackmypg app alternative',
    'pg management software india',
    'trackmypg vs runmypg',
    'free pg software india',
  ],
});

/**
 * Only RunMyPG facts are stated. We do not describe a competitor's pricing or features,
 * because we cannot keep those accurate — readers are told to verify them directly.
 */
const CHECKLIST: { criterion: string; why: string; runmypg: string }[] = [
  {
    criterion: 'Price and contract',
    why: 'Per-bed or per-property fees add up as you grow.',
    runmypg: 'Free while in beta, no credit card, no auto-renewal.',
  },
  {
    criterion: 'Bed-level occupancy',
    why: 'Sharing rooms need bed A/B/C, not just a room status.',
    runmypg: 'Rooms with individual beds marked occupied or vacant.',
  },
  {
    criterion: 'How rent is collected',
    why: 'A built-in gateway can mean transaction fees on rent.',
    runmypg: 'No gateway: tenants pay you by UPI, cash or bank; you mark the bill paid.',
  },
  {
    criterion: 'Electricity billing',
    why: 'Sub-meter charges are a monthly argument if they live outside the bill.',
    runmypg: 'Enter readings on the tenant’s bill; units × rate is added.',
  },
  {
    criterion: 'Phone and desk',
    why: 'Rounds happen on the phone; reconciliation happens on a laptop.',
    runmypg: 'Web console + Android app on the same login and data.',
  },
  {
    criterion: 'Leaving Excel',
    why: 'Re-typing every tenant slows the switch.',
    runmypg: 'CSV template for bulk tenant import, and CSV export back out.',
  },
];

const FAQS = [
  {
    q: 'Is RunMyPG a good TrackMyPG alternative?',
    a: 'RunMyPG is a free option for Indian PG owners who want bed-level occupancy, monthly bills, electricity charges and deposits on web and Android. Compare it on the checklist above and confirm the other product’s current pricing and features on its own website.',
  },
  {
    q: 'Is RunMyPG really free during beta?',
    a: 'Yes. All owner features are free during beta with no credit card. If paid plans start later, price and cancellation terms will be published before any charge.',
  },
  {
    q: 'How do I move my tenants into RunMyPG?',
    a: 'Add your property, rooms and beds first, then add tenants to empty beds or import them with the CSV template on the web console. Keep your old system until your first month’s bills match.',
  },
  {
    q: 'Does RunMyPG take a cut of rent?',
    a: 'No. RunMyPG is not a payment gateway, so there is no transaction fee. Tenants pay you directly and you mark the bill paid.',
  },
];

export default function TrackMyPgAlternativePage() {
  const url = `${SITE_URL}${PATH}`;
  const jsonLd = jsonLdGraph(
    breadcrumbJsonLd([{ name: 'TrackMyPG Alternative', path: PATH }]),
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      name: TITLE,
      description: DESCRIPTION,
      url,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#app` },
    },
    faqPageJsonLd(FAQS),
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
              <span aria-current="page">TrackMyPG alternative</span>
            </nav>

            <article className={c.body}>
              <p className={c.kicker}>Choosing PG software · India</p>
              <h1 className={c.title}>Looking for a TrackMyPG alternative?</h1>
              <p className={c.lead}>
                If you are comparing PG management apps, judge them on what you do every month: which beds are empty,
                who has paid, what electricity to add and what deposit to return. Here is a checklist, and how RunMyPG
                handles each point.
              </p>
              <div className={c.ctas}>
                <Link href="/signup" className={c.primary}>
                  Start free — no card
                </Link>
                <Link href="/download" prefetch={false} className={c.android}>
                  Get the Android app
                </Link>
              </div>

              <section className={c.answer} aria-labelledby="direct-answer">
                <h2 id="direct-answer">What is a free alternative to TrackMyPG?</h2>
                <p>
                  RunMyPG is free PG management software for Indian owners, with a web console and an Android app on
                  one account. It covers bed occupancy, tenants, monthly bills, electricity charges, WhatsApp reminders
                  and security deposits.
                </p>
              </section>

              <section>
                <h2>What to compare in any PG management app</h2>
                <p>
                  We only describe RunMyPG below. Pricing and features of other products change, so check them on their
                  own websites before you decide.
                </p>
              </section>
            </article>

            <div className={t.inner} style={{ marginTop: 8 }}>
              <div className={t.tableWrap}>
                <table className={t.table}>
                  <caption>PG software checklist and how RunMyPG handles each point</caption>
                  <thead>
                    <tr>
                      <th scope="col">What to check</th>
                      <th scope="col">Why it matters</th>
                      <th scope="col">RunMyPG</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CHECKLIST.map((row) => (
                      <tr key={row.criterion}>
                        <th scope="row">{row.criterion}</th>
                        <td className={t.colExcel}>{row.why}</td>
                        <td className={t.colUs}>
                          <span className={t.check} aria-hidden="true">
                            ✓
                          </span>
                          {row.runmypg}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <article className={c.body}>
              <section className={c.faqs} aria-labelledby="alt-faq">
                <h2 id="alt-faq">Frequently asked questions</h2>
                {FAQS.map((faq) => (
                  <div key={faq.q} className={c.faq}>
                    <h3>{faq.q}</h3>
                    <p>{faq.a}</p>
                  </div>
                ))}
              </section>

              <p className={c.relatedLabel}>Keep reading</p>
              <div className={c.related}>
                <Link href="/pg-management-software">PG management software</Link>
                <Link href="/pg-rent-collection-software">PG rent collection</Link>
                <Link href="/blog/choose-pg-management-software-india-2026">How to choose PG software</Link>
                <Link href="/blog/excel-vs-pg-software">Excel vs PG software</Link>
              </div>
            </article>
          </div>

          <WorkflowSteps headingId="alt-workflow-heading" alt />
          <PlatformSync headingId="alt-sync-heading" />
          <ExcelComparison headingId="alt-excel-heading" alt />
          <FreeToolsStrip headingId="alt-tools-heading" />
          <CtaBand />
        </main>
      </MarketingFrame>
    </>
  );
}
