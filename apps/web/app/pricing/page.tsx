import Link from 'next/link';
import {
  BedDouble,
  Check,
  ClipboardList,
  IndianRupee,
  MessageSquareText,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { JsonLd } from '@/components/JsonLd';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { CtaBand } from '@/components/marketing/ConversionBlocks';
import {
  COST_COMPARISON,
  FEATURE_GROUPS,
  NOT_INCLUDED,
  PLAN_HIGHLIGHTS,
  PRICING_FAQS,
  TRUST_POINTS,
  pricingFeatures,
} from '@/content/pricing';
import { SITE_NAME, SITE_URL, breadcrumbJsonLd, faqPageJsonLd, jsonLdGraph, pageMetadata } from '@/lib/seo';
import { FeatureTable } from './FeatureTable';
import p from './pricing.module.css';

const PATH = '/pricing';
const TITLE = 'RunMyPG Pricing: Free PG Management Software';
const DESCRIPTION =
  'RunMyPG is free for PG and hostel owners: unlimited beds, multiple properties, rent bills, receipts, deposits and caretaker logins on web and Android. No card.';

export const metadata = pageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH,
  keywords: ['pg management software price', 'free pg management software', 'pg software pricing india', 'free hostel management app'],
});

const GROUP_ICONS = { beds: BedDouble, money: IndianRupee, ops: ClipboardList, team: Users } as const;

export default function PricingPage() {
  const features = pricingFeatures();
  const url = `${SITE_URL}${PATH}`;
  const jsonLd = jsonLdGraph(
    breadcrumbJsonLd([{ name: 'Pricing', path: PATH }]),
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
    {
      '@type': 'Offer',
      '@id': `${url}#free`,
      name: `${SITE_NAME} Free plan`,
      price: '0',
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      url,
      itemOffered: { '@id': `${SITE_URL}/#app` },
    },
    faqPageJsonLd(PRICING_FAQS, `${url}#faq`),
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <MarketingFrame navScrolled>
        <div className={p.page}>
          {/* ── Hero ── */}
          <header className={p.hero}>
            <nav className={p.crumbs} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">›</span>
              <span aria-current="page">Pricing</span>
            </nav>
            <p className={p.pill}>Simple, honest pricing</p>
            <h1 className={p.title}>
              Your whole PG, managed for <span className={p.accent}>₹0</span>
            </h1>
            <p className={p.lead}>
              Beds, tenants, rent bills, receipts, electricity, deposits and staff — every feature is free on the web
              and on Android. No credit card, no trial clock and no fee on the rent you collect.
            </p>
          </header>

          {/* ── Plan cards ── */}
          <section className={p.cards} aria-label="Plans">
            <article className={`${p.card} ${p.cardMain}`}>
              <span className={p.ribbon}>Everything included</span>
              <div className={p.cardHead}>
                <span className={p.cardIcon}>
                  <Sparkles size={20} />
                </span>
                <div>
                  <h2 className={p.cardTitle}>Free plan</h2>
                  <p className={p.cardSub}>For every PG and hostel owner</p>
                </div>
              </div>
              <p className={p.price}>
                ₹0 <span>/ month</span>
              </p>
              <p className={p.priceNote}>No card · no GST · nothing to renew</p>
              <Link href="/signup" className={p.btnPrimary}>
                Start free →
              </Link>
              <ul className={p.ticks}>
                {PLAN_HIGHLIGHTS.map((h) => (
                  <li key={h}>
                    <Check size={16} aria-hidden="true" /> {h}
                  </li>
                ))}
              </ul>
            </article>

            <article className={p.card}>
              <div className={p.cardHead}>
                <span className={p.cardIcon}>
                  <MessageSquareText size={20} />
                </span>
                <div>
                  <h2 className={p.cardTitle}>Switching from Excel?</h2>
                  <p className={p.cardSub}>Or from another app</p>
                </div>
              </div>
              <p className={p.cardBody}>
                Tell us how many beds and properties you run. We will show you the setup order and how to import your
                tenants from a CSV file.
              </p>
              <Link href="/contact" className={p.btnOutline}>
                Talk to us →
              </Link>
              <ul className={p.ticks}>
                <li>
                  <Check size={16} aria-hidden="true" /> CSV template for bulk tenant import
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> 24/7 support by email
                </li>
                <li>
                  <Check size={16} aria-hidden="true" /> English &amp; Hindi
                </li>
              </ul>
            </article>

            <article className={p.card}>
              <div className={p.cardHead}>
                <span className={p.cardIcon}>
                  <PlayCircle size={20} />
                </span>
                <div>
                  <h2 className={p.cardTitle}>Try before you sign up</h2>
                  <p className={p.cardSub}>No account needed</p>
                </div>
              </div>
              <p className={p.cardBody}>
                Click through a sample PG in the live demo, or use the free tools — rent receipts, electricity split,
                deposit settlement and profit.
              </p>
              <Link href="/demo" className={p.btnOutline}>
                Open the live demo →
              </Link>
              <Link href="/free-tools" className={p.textLink}>
                Or try the free PG tools
              </Link>
            </article>
          </section>

          <ul className={p.trust} aria-label="Pricing promises">
            {TRUST_POINTS.map((t) => (
              <li key={t}>
                <ShieldCheck size={15} aria-hidden="true" /> {t}
              </li>
            ))}
          </ul>

          {/* ── Everything included ── */}
          <section className={p.section} aria-labelledby="included-title">
            <p className={p.kicker}>What you get free</p>
            <h2 id="included-title" className={p.h2}>
              Everything included, nothing locked
            </h2>
            <p className={p.sub}>
              There is one plan, and it has every feature. These are the {features.length} features live today.
            </p>
            <div className={p.groups}>
              {FEATURE_GROUPS.map((g) => {
                const Icon = GROUP_ICONS[g.id as keyof typeof GROUP_ICONS];
                return (
                  <article key={g.id} className={p.group}>
                    <span className={p.groupIcon}>
                      <Icon size={20} />
                    </span>
                    <h3>{g.title}</h3>
                    <p>{g.blurb}</p>
                    <ul>
                      {g.features.map((f) => (
                        <li key={f}>
                          <Check size={15} aria-hidden="true" /> {f}
                        </li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </section>

          {/* ── Feature by feature ── */}
          <section className={p.section} aria-labelledby="compare-title">
            <p className={p.kicker}>Compare</p>
            <h2 id="compare-title" className={p.h2}>
              Feature by feature
            </h2>
            <p className={p.sub}>What each feature does, and where you can use it.</p>
            <FeatureTable features={features} />
          </section>

          {/* ── Cost comparison ── */}
          <section className={p.section} aria-labelledby="cost-title">
            <p className={p.kicker}>What free really means</p>
            <h2 id="cost-title" className={p.h2}>
              RunMyPG Free vs a typical paid PG app
            </h2>
            <p className={p.sub}>The costs that add up month after month — and what they are on RunMyPG.</p>
            <div className={p.tableWrap}>
              <table className={`${p.table} ${p.costTable}`}>
                <thead>
                  <tr>
                    <th scope="col">What you pay for</th>
                    <th scope="col" className={p.colFree}>
                      RunMyPG Free
                    </th>
                    <th scope="col">Typical paid PG app</th>
                  </tr>
                </thead>
                <tbody>
                  {COST_COMPARISON.map((r) => (
                    <tr key={r.item}>
                      <th scope="row">{r.item}</th>
                      <td className={`${p.colFree} ${p.good}`}>
                        <Check size={15} aria-hidden="true" /> {r.runmypg}
                      </td>
                      <td className={p.muted}>{r.typical}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className={p.fine}>
              The right-hand column describes common patterns, not any one product. Pricing and features of other apps
              change, so check them on their own websites.
            </p>
          </section>

          {/* ── Honest limits ── */}
          <section className={p.section} aria-labelledby="limits-title">
            <p className={p.kicker}>Good to know</p>
            <h2 id="limits-title" className={p.h2}>
              What RunMyPG does not do
            </h2>
            <p className={p.sub}>So you know exactly what you are signing up for.</p>
            <div className={p.limits}>
              {NOT_INCLUDED.map((n) => (
                <article key={n.title} className={p.limit}>
                  <h3>{n.title}</h3>
                  <p>{n.body}</p>
                </article>
              ))}
            </div>
          </section>

          {/* ── FAQ ── */}
          <section className={p.faqSection} id="faq" aria-labelledby="faq-title">
            <h2 id="faq-title" className={p.h2}>
              Pricing questions
            </h2>
            <div className={p.faqList}>
              {PRICING_FAQS.map((f) => (
                <details key={f.q} className={p.faqItem}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
            <div className={p.help}>
              <span className={p.cardIcon}>
                <MessageSquareText size={20} />
              </span>
              <div>
                <p className={p.helpTitle}>Not sure it fits your PG?</p>
                <p className={p.helpBody}>
                  Tell us how many beds and properties you run and how you manage rent today. We reply 24/7.
                </p>
              </div>
              <Link href="/contact" className={p.btnOutline}>
                Contact us →
              </Link>
            </div>
          </section>
        </div>
        <CtaBand
          title="See it on your own PG — free."
          body="Add one building, its rooms and beds, send this month's bills, and decide on real data. No card."
        />
      </MarketingFrame>
    </>
  );
}
