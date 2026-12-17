'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CITIES, MARKETING_CAPABILITIES, MARKETING_FAQS, PRICING_ITEMS } from '@/content/marketing';
import { getLatestPosts } from '@/content/blog';
import { getCityGuides } from '@/content/cities';
import { getSolutionPages } from '@/content/solutions';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { MarketingNav } from '@/components/marketing/MarketingNav';
import { GeoEntitySection } from '@/components/marketing/GeoEntitySection';
import {
  CtaBand,
  ExcelComparison,
  FreeToolsStrip,
  PlatformSync,
  StickyMobileCta,
  WorkflowSteps,
} from '@/components/marketing/ConversionBlocks';
import { DemoSection } from '@/components/marketing/InteractiveDemo';
import { useAuth } from '@/providers/AuthProvider';
import s from '@/components/marketing/marketing.module.css';
import b from './blog/blog.module.css';

/* ══════════════════════════════════════════════════
   PAGE
   ══════════════════════════════════════════════════ */

export function MarketingHome() {
  const { session } = useAuth();
  const isLoggedIn = Boolean(session);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const latestPosts = getLatestPosts(3);
  const solutions = getSolutionPages();
  const cityGuides = getCityGuides();
  const primaryHref = isLoggedIn ? '/dashboard' : '/signup';
  const primaryLabel = isLoggedIn ? 'Go to Dashboard →' : 'Start free — no card →';

  return (
    <>
      <MarketingNav isLoggedIn={isLoggedIn} onHome />

      <main>
        <section className={s.hero} aria-labelledby="hero-heading">
          <div className={s.heroGrain} />
          <div className={s.heroGridDecor} />
          <div className={s.heroInner}>
            <div className={s.heroContent}>
              <p className={s.heroKicker}>PG &amp; hostel management software · India</p>
              <h1 id="hero-heading" className={s.heroTitle}>
                Run your PG
                <br />
                <span className={s.heroTitleAccent}>like a business.</span>
              </h1>
              <p className={s.heroSubtitle}>
                Know which beds are empty, who owes rent and which deposits need a refund. One owner account on the web
                and Android, always in sync. Free during beta.
              </p>
              <ul className={s.heroCaps} aria-label="Key features">
                {MARKETING_CAPABILITIES.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <div className={s.heroCtas}>
                <Link href={primaryHref} className={s.btnHeroPrimary}>
                  {primaryLabel}
                </Link>
                <Link href="/download" prefetch={false} className={s.btnHeroAndroid}>
                  Get the Android app
                </Link>
              </div>
              <ul className={s.heroTrust}>
                <li>Free in beta</li>
                <li>No credit card</li>
                <li>No transaction fees</li>
                <li>Web + Android, same data</li>
              </ul>
              <a href="#demo" className={s.heroToolsLink}>
                ▶ Not ready to sign up? Try the interactive demo — no account needed →
              </a>
              <div className={s.heroBadge}>
                <a href="https://forg.to/projects/runmypg" target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- third-party badge */}
                  <img
                    src="https://forg.to/api/badges/featured/runmypg?theme=dark&shape=rounded"
                    alt="RunMyPG featured on Forg"
                    height={40}
                    loading="lazy"
                    style={{ display: 'block', height: 40, width: 'auto' }}
                  />
                </a>
              </div>
            </div>

            <div className={s.heroVisual}>
              <div className={s.heroVisualFrame} />
              <span className={`${s.heroMark} ${s.heroMarkTL}`} />
              <span className={`${s.heroMark} ${s.heroMarkBR}`} />
              <HeroShowcase />
            </div>
          </div>
        </section>

        {/* ── CITIES ── */}
        <section className={s.socialProof} aria-label="City guides">
          <div className={s.socialProofInner}>
            <p className={s.socialProofLabel}>Works in any Indian city — local guides for</p>
            <span className={s.socialProofDivider} />
            <div className={s.cityList}>
              {CITIES.map((name) => {
                const guide = cityGuides.find((city) => city.name === name);
                return guide ? (
                  <Link key={name} href={`/cities/${guide.slug}`} className={s.city}>
                    {name}
                  </Link>
                ) : (
                  <span key={name} className={s.city}>
                    {name}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        <DemoSection signupHref={primaryHref} />

        {/* ── PRODUCT SHOWCASE (Web + Mobile) ── */}
        <section id="product" className={s.productSection} aria-labelledby="product-heading">
          <div className={s.sectionInner}>
            <Reveal className={s.productHeader}>
              <p className={s.sectionKicker}>Product</p>
              <h2 id="product-heading" className={s.sectionTitle}>
                Web console and Android app.
              </h2>
              <p className={s.sectionSubtitle}>
                Full owner dashboard in the browser. Android when you are at the property — occupancy, tenants, rent and
                bills.
              </p>
            </Reveal>

            <Reveal delay={80}>
              <div className={s.productShowcase}>
                <div className={s.productWebCol}>
                  <div className={s.productLabel}>
                    <span className={s.productLabelDot} />
                    Web owner console
                  </div>
                  <WebConsoleMockup large />
                  <p className={s.productCaption}>Dashboard, occupancy, bills and settings — the full owner console.</p>
                </div>

                <div className={s.productMobileCol}>
                  <div className={s.productLabel}>
                    <span className={`${s.productLabelDot} ${s.productLabelDotMobile}`} />
                    Android app
                  </div>
                  <div className={s.phoneRow}>
                    <MobilePhoneMockup screen="dashboard" tilt="left" />
                    <MobilePhoneMockup screen="beds" tilt="center" featured />
                    <MobilePhoneMockup screen="bills" tilt="right" />
                  </div>
                  <p className={s.productCaption}>On site: check occupancy, add a tenant, mark rent paid.</p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        <PlatformSync primaryHref={primaryHref} primaryLabel={primaryLabel} />

        {/* ── FEATURES ── */}
        <section id="features" className={s.sectionWrap} aria-labelledby="features-heading">
          <div className={s.sectionInner}>
            <Reveal className={s.featuresHeader}>
              <p className={s.sectionKicker}>Features</p>
              <h2 id="features-heading" className={s.sectionTitle}>
                From empty bed to paid bill. One connected workspace.
              </h2>
              <p className={s.sectionSubtitle}>
                Built for Indian PG and hostel owners: occupancy, tenants, rent and deposits — not hotel PMS.
              </p>
            </Reveal>
            <div className={s.bentoGrid}>
              <Reveal className={`${s.bentoCard} ${s.bentoLarge}`}>
                <span className={s.bentoCardKicker}>Primary feature</span>
                <h3 className={s.bentoCardTitleLarge}>Bed occupancy map</h3>
                <p className={s.bentoCardDesc}>
                  See every room and every bed at a glance. Know which beds are vacant or occupied without walking the
                  hallways.
                </p>
                <div className={s.featureVisual}>
                  <OccupancyVisual />
                </div>
              </Reveal>

              <Reveal className={`${s.bentoCard} ${s.bentoMedium}`} delay={80}>
                <h3 className={s.bentoCardTitle}>Rent, bills &amp; electricity</h3>
                <p className={s.bentoCardDesc}>
                  Generate monthly bills, add sub-meter electricity, record full or part payments and send a numbered
                  receipt on WhatsApp.
                </p>
                <div className={s.featureVisual}>
                  <RentVisual />
                </div>
              </Reveal>

              <Reveal className={`${s.bentoCard} ${s.bentoMedium}`} delay={160}>
                <h3 className={s.bentoCardTitle}>Tenant onboarding</h3>
                <p className={s.bentoCardDesc}>
                  Add tenants to beds, set rent and security deposit, and keep contact details in one place.
                </p>
                <div className={s.featureVisual}>
                  <TenantVisual />
                </div>
              </Reveal>

              <Reveal className={`${s.bentoCard} ${s.bentoSmall}`} delay={60}>
                <h3 className={s.bentoCardTitle}>Security deposits</h3>
                <p className={s.bentoCardDesc}>
                  Keep deposits on the tenant record and mark refunds after vacate — no digging through spreadsheets.
                </p>
                <div className={s.featureVisual}>
                  <DepositVisual />
                </div>
              </Reveal>

              <Reveal className={`${s.bentoCard} ${s.bentoSmall}`} delay={120}>
                <h3 className={s.bentoCardTitle}>Multi-property</h3>
                <p className={s.bentoCardDesc}>Manage multiple PGs from one account and switch properties instantly.</p>
                <div className={s.featureVisual}>
                  <PropertyVisual />
                </div>
              </Reveal>

              <Reveal className={`${s.bentoCard} ${s.bentoSmall}`} delay={180}>
                <h3 className={s.bentoCardTitle}>Web + Android</h3>
                <p className={s.bentoCardDesc}>
                  Owner dashboard on the web. Android app at the property. Same login, same data.
                </p>
                <div className={s.featureVisual}>
                  <SyncVisual />
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        <section className={s.operationsSection} aria-labelledby="operations-heading">
          <div className={s.sectionInner}>
            <Reveal className={s.operationsSuite} delay={120}>
              <div className={s.operationsIntro}>
                <p className={s.sectionKicker}>Everything live today</p>
                <h2 id="operations-heading">Every workflow, connected to the same property data.</h2>
                <p>
                  Rooms, tenants and bills sit underneath every tool — so nothing becomes another disconnected sheet.
                </p>
                <Link href={primaryHref} className={s.operationsCta}>
                  {isLoggedIn ? 'Open your workspace →' : 'Start managing free →'}
                </Link>
              </div>
              <div className={s.operationsGrid}>
                {[
                  ['Tenant management', 'Profiles, bed assignment, rent and stay history.'],
                  ['Payment tracking', 'UPI, cash and bank records — full or part payment, balance always visible.'],
                  ['Rent receipts', 'Numbered receipt for every payment. Share on WhatsApp or save as PDF.'],
                  ['Room / bed transfer', 'Shift a tenant to another bed; bills, deposit and history move with them.'],
                  ['Move-out notice', 'Set a leaving date; the bed shows “Leaving soon” so you can refill it early.'],
                  ['Enquiry tracker', 'Log calls and walk-ins, book visits, get call-back reminders, convert in one tap.'],
                  ['Tenant documents', 'ID proof, photo, agreement and police verification — private uploads, checklist per tenant.'],
                  ['Staff salary', 'See whose salary is due; paying records it as an expense automatically.'],
                  ['Monthly bills', 'Generate rent bills for every active tenant, plus electricity.'],
                  ['Financial reports', 'Revenue, collections and occupancy with CSV export (web).'],
                  ['Support tickets', 'Triage maintenance and billing issues by priority and status.'],
                  ['Guest & short stays', 'Use empty beds for date-checked nightly bookings.'],
                  ['Bulk import & export', 'Move tenant data in and out of Excel-compatible CSV (web).'],
                  ['WhatsApp reminders & notices', 'Pre-filled messages you review and send yourself.'],
                  ['Expenses & monthly profit', 'Owner-only expense log; profit after expenses on the dashboard.'],
                  ['Caretaker login', 'Staff handle beds, check-ins, enquiries and tickets — never see rent or expenses.'],
                  ['Automatic late fees', 'One-time or per-day fee with grace days, a cap and one-tap Waive.'],
                  ['Security deposits', 'Held on the tenant record, refunded with deductions at move-out.'],
                ].map(([title, description]) => (
                  <div className={s.operationCard} key={title}>
                    <span className={s.operationLive}>Live now</span>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        <WorkflowSteps primaryHref={primaryHref} primaryLabel={primaryLabel} alt />

        <ExcelComparison
          primaryHref={primaryHref}
          primaryLabel={isLoggedIn ? 'Go to Dashboard →' : 'Move off Excel — free →'}
        />

        {/* ── SOLUTIONS HUB ── */}
        <section className={s.sectionWrapAlt} aria-labelledby="seo-hub-heading">
          <div className={s.sectionInner}>
            <Reveal className={s.featuresHeader}>
              <p className={s.sectionKicker}>Find your use case</p>
              <h2 id="seo-hub-heading" className={s.sectionTitle}>
                Occupancy, hostels, tenants and rent — in plain words.
              </h2>
              <p className={s.sectionSubtitle}>
                Same product, different questions. Start with the page that matches what you searched for.
              </p>
            </Reveal>
            <div className={b.grid} style={{ marginBottom: 0 }}>
              {solutions.map((page) => (
                <Link key={page.slug} href={page.path} className={b.card}>
                  <div className={b.cardMeta}>
                    <span>{page.kicker}</span>
                  </div>
                  <h3 className={b.cardTitle}>{page.h1}</h3>
                  <p className={b.cardDesc}>{page.description}</p>
                  <span className={b.cardMore}>Read more →</span>
                </Link>
              ))}
              <Link href="/trackmypg-alternative" className={b.card}>
                <div className={b.cardMeta}>
                  <span>Comparing tools</span>
                </div>
                <h3 className={b.cardTitle}>Looking for a TrackMyPG alternative?</h3>
                <p className={b.cardDesc}>
                  What to compare when you choose PG software, and how RunMyPG handles beds, rent and deposits.
                </p>
                <span className={b.cardMore}>Compare →</span>
              </Link>
            </div>
          </div>
        </section>

        <FreeToolsStrip />

        {/* ── PRICING ── */}
        <section id="pricing" className={s.sectionWrapAlt} aria-labelledby="pricing-heading">
          <div className={s.sectionInner}>
            <div className={s.pricingLayout}>
              <Reveal className={s.pricingContent}>
                <p className={s.sectionKicker}>Pricing</p>
                <h2 id="pricing-heading" className={s.sectionTitle}>
                  How much does RunMyPG cost?
                </h2>
                <p className={s.sectionSubtitle} style={{ marginTop: 16 }}>
                  RunMyPG is free while in beta, with every feature included and no credit card. If paid plans start
                  later, price and cancellation terms will be published here before any charge.
                </p>
              </Reveal>
              <Reveal delay={100}>
                <div className={s.pricingPanel}>
                  <div className={s.pricingPanelGrain} />
                  <div className={s.pricingPanelInner}>
                    <span className={s.pricingBadge}>Beta access</span>
                    <p className={s.pricingAmount}>₹0</p>
                    <p className={s.pricingPeriod}>Free while in beta — no credit card required</p>
                    <ul className={s.pricingList}>
                      {PRICING_ITEMS.map((item) => (
                        <li key={item} className={s.pricingListItem}>
                          <span className={s.pricingCheck}>✓</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                    <Link href={primaryHref} className={s.pricingCta}>
                      {isLoggedIn ? 'Go to Dashboard →' : 'Start for free →'}
                    </Link>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className={s.sectionWrap} aria-labelledby="faq-heading">
          <div className={s.sectionInner}>
            <div className={s.faqLayout}>
              <Reveal className={s.faqContent}>
                <p className={s.sectionKicker}>FAQ</p>
                <h2 id="faq-heading" className={s.sectionTitle}>
                  Questions owners ask before switching.
                </h2>
                <p className={s.sectionSubtitle} style={{ marginTop: 16 }}>
                  Pricing, Android, Excel, payments and reminders. Anything else? <Link href="/contact">Contact us</Link>{' '}
                  or read the <Link href="/help">Help Center</Link>.
                </p>
              </Reveal>
              <div className={s.faqAccordion}>
                {MARKETING_FAQS.map((faq, i) => (
                  <div key={faq.q} className={s.faqItem}>
                    <h3 style={{ margin: 0, font: 'inherit' }}>
                      <button
                        type="button"
                        className={s.faqQuestion}
                        onClick={() => setOpenFaq(openFaq === i ? null : i)}
                        aria-expanded={openFaq === i}
                        aria-controls={`faq-answer-${i}`}
                        id={`faq-question-${i}`}
                      >
                        {faq.q}
                        <span className={`${s.faqIcon} ${openFaq === i ? s.faqIconOpen : ''}`} aria-hidden="true">
                          +
                        </span>
                      </button>
                    </h3>
                    <div
                      id={`faq-answer-${i}`}
                      role="region"
                      aria-labelledby={`faq-question-${i}`}
                      className={`${s.faqAnswer} ${openFaq === i ? s.faqAnswerOpen : ''}`}
                    >
                      <p className={s.faqAnswerText}>{faq.a}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── BLOG ── */}
        <section id="blog" className={s.sectionWrapAlt} aria-labelledby="blog-heading">
          <div className={s.sectionInner}>
            <Reveal className={s.featuresHeader}>
              <p className={s.sectionKicker}>Blog</p>
              <h2 id="blog-heading" className={s.sectionTitle}>
                Guides for PG owners.
              </h2>
              <p className={s.sectionSubtitle}>
                Occupancy, rent, deposits and software — written for Indian PG operators, not hotel chains.
              </p>
            </Reveal>
            <div className={b.grid} style={{ marginBottom: 28 }}>
              {latestPosts.map((post) => (
                <Link key={post.slug} href={`/blog/${post.slug}`} className={b.card}>
                  <div className={b.cardMeta}>
                    <span>{post.category}</span>
                    <span>{post.readMins} min</span>
                  </div>
                  <h3 className={b.cardTitle}>{post.title}</h3>
                  <p className={b.cardDesc}>{post.description}</p>
                  <span className={b.cardMore}>Read guide →</span>
                </Link>
              ))}
            </div>
            <p style={{ textAlign: 'center', margin: 0 }}>
              <Link href="/blog" className={s.footerLink} style={{ fontWeight: 600 }}>
                View all guides →
              </Link>
              {' · '}
              <Link href="/about" className={s.footerLink} style={{ fontWeight: 600 }}>
                About RunMyPG →
              </Link>
            </p>
          </div>
        </section>

        <CtaBand
          title="Start managing your PG today."
          body="Put occupancy, tenants, rent and deposits on one dashboard, on web and Android. Free while we are in beta."
          primaryHref={primaryHref}
          primaryLabel={isLoggedIn ? 'Go to Dashboard →' : 'Create free account →'}
        />
      </main>

      <GeoEntitySection />
      <MarketingFooter />
      {!isLoggedIn ? <StickyMobileCta /> : null}
    </>
  );
}

/* ══════════════════════════════════════════════════
   HERO SHOWCASE + PRODUCT MOCKUPS
   ══════════════════════════════════════════════════ */

function HeroShowcase() {
  return (
    <div className={s.heroShowcase}>
      <div className={s.heroShowcaseWeb}>
        <WebConsoleMockup />
      </div>
      <div className={s.heroShowcasePhone}>
        <MobilePhoneMockup screen="beds" featured />
      </div>
    </div>
  );
}

function WebConsoleMockup({ large }: { large?: boolean }) {
  return (
    <div className={[s.webMock, large ? s.webMockLarge : ''].filter(Boolean).join(' ')}>
      <div className={s.webMockChrome}>
        <span className={`${s.mockupDot} ${s.mockupDotRed}`} />
        <span className={`${s.mockupDot} ${s.mockupDotYellow}`} />
        <span className={`${s.mockupDot} ${s.mockupDotGreen}`} />
        <span className={s.mockupLabel}>RunMyPG — Dashboard</span>
      </div>
      <div className={s.webMockBody}>
        <aside className={s.webSidebar}>
          <div className={s.webSidebarBrand}>
            <span className={s.webSidebarMark}>R</span>
            {large ? <span className={s.webSidebarName}>RunMyPG</span> : null}
          </div>
          {large ? (
            <p className={s.webSidebarProperty}>
              <small>Active property</small>
              Sharma PG · Noida
            </p>
          ) : null}
          <nav className={s.webSidebarNav}>
            <span className={`${s.webNavItem} ${s.webNavItemActive}`}>Dashboard</span>
            <span className={s.webNavItem}>Beds</span>
            <span className={s.webNavItem}>Bills</span>
            <span className={s.webNavItem}>Settings</span>
          </nav>
        </aside>
        <main className={s.webMain}>
          <div className={s.webMainTop}>
            <div>
              <p className={s.webMainKicker}>Dashboard</p>
              <h3 className={s.webMainTitle}>Sharma PG</h3>
            </div>
            <span className={s.webMainPill}>September 2026</span>
          </div>
          <div className={s.webStats}>
            <div className={s.webStat}>
              <p>Occupied</p>
              <strong className={s.webStatGreen}>42</strong>
            </div>
            <div className={s.webStat}>
              <p>Empty</p>
              <strong className={s.webStatRed}>6</strong>
            </div>
            <div className={s.webStat}>
              <p>Collected</p>
              <strong>₹14,000</strong>
            </div>
            <div className={s.webStat}>
              <p>Pending</p>
              <strong className={s.webStatOchre}>₹0</strong>
            </div>
          </div>
          <div className={s.webBedSection}>
            <p className={s.webBedLabel}>Quick occupancy</p>
            <div className={s.webRoom}>
              <span>Room 1</span>
              <div className={s.webBeds}>
                <span className={s.webBedOn}>A · Arjun</span>
                <span className={s.webBedOn}>B · Kabir</span>
              </div>
            </div>
            <div className={s.webRoom}>
              <span>Room 2</span>
              <div className={s.webBeds}>
                <span className={s.webBedOn}>A · Priya</span>
                <span className={s.webBedEmpty}>B · Empty</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

type MobileScreen = 'dashboard' | 'beds' | 'bills';

function MobilePhoneMockup({
  screen,
  tilt,
  featured,
}: {
  screen: MobileScreen;
  tilt?: 'left' | 'center' | 'right';
  featured?: boolean;
}) {
  return (
    <div
      className={[
        s.phone,
        featured ? s.phoneFeatured : '',
        tilt === 'left' ? s.phoneTiltLeft : '',
        tilt === 'right' ? s.phoneTiltRight : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={s.phoneFrame}>
        <div className={s.phoneNotch} />
        <div className={s.phoneScreen}>
          {screen === 'dashboard' ? <MobileDashboardScreen /> : null}
          {screen === 'beds' ? <MobileBedsScreen /> : null}
          {screen === 'bills' ? <MobileBillsScreen /> : null}
        </div>
        <div className={s.phoneHomeBar} />
      </div>
      <p className={s.phoneCaption}>
        {screen === 'dashboard' ? 'Dashboard' : screen === 'beds' ? 'Beds' : 'Bills'}
      </p>
    </div>
  );
}

function MobileDashboardScreen() {
  return (
    <div className={s.mScreen}>
      <p className={s.mKicker}>Sharma PG</p>
      <h4 className={s.mTitle}>Overview</h4>
      <div className={s.mStats}>
        <div><span>Occupied</span><strong>2</strong></div>
        <div><span>Empty</span><strong>0</strong></div>
        <div><span>Pending</span><strong className={s.mOchre}>₹0</strong></div>
      </div>
      <div className={s.mCard}>
        <p className={s.mCardTitle}>This month</p>
        <p className={s.mCardValue}>₹14,000 collected</p>
      </div>
      <div className={s.mBottomNav}>
        <span className={s.mNavOn}>Home</span>
        <span>Beds</span>
        <span>Bills</span>
        <span>More</span>
      </div>
    </div>
  );
}

function MobileBedsScreen() {
  return (
    <div className={s.mScreen}>
      <p className={s.mKicker}>Beds</p>
      <h4 className={s.mTitle}>Occupancy</h4>
      <div className={s.mRoomCard}>
        <p>Room 1 · 2/2 filled</p>
        <div className={s.mBedRow}>
          <span className={s.mBedFilled}>A Arjun</span>
          <span className={s.mBedFilled}>B Kabir</span>
        </div>
      </div>
      <div className={s.mRoomCard}>
        <p>Room 2 · 1/2 filled</p>
        <div className={s.mBedRow}>
          <span className={s.mBedFilled}>A Priya</span>
          <span className={s.mBedVacant}>B Empty</span>
        </div>
      </div>
      <div className={s.mBottomNav}>
        <span>Home</span>
        <span className={s.mNavOn}>Beds</span>
        <span>Bills</span>
        <span>More</span>
      </div>
    </div>
  );
}

function MobileBillsScreen() {
  return (
    <div className={s.mScreen}>
      <p className={s.mKicker}>Bills</p>
      <h4 className={s.mTitle}>September 2026</h4>
      <div className={s.mBillRow}>
        <div>
          <strong>Arjun</strong>
          <span>Room 1-A</span>
        </div>
        <span className={s.mBillPaid}>Paid</span>
      </div>
      <div className={s.mBillRow}>
        <div>
          <strong>Kabir</strong>
          <span>Room 1-B</span>
        </div>
        <span className={s.mBillPaid}>Paid</span>
      </div>
      <div className={s.mBillRow}>
        <div>
          <strong>Priya</strong>
          <span>Room 2-A</span>
        </div>
        <span className={s.mBillPending}>Pending</span>
      </div>
      <div className={s.mBottomNav}>
        <span>Home</span>
        <span>Beds</span>
        <span className={s.mNavOn}>Bills</span>
        <span>More</span>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   FEATURE CARD VISUALS
   ══════════════════════════════════════════════════ */

function OccupancyVisual() {
  const rooms = [
    { label: 'Room 101', beds: ['full', 'full', 'empty'] },
    { label: 'Room 102', beds: ['full', 'full', 'full'] },
    { label: 'Room 103', beds: ['full', 'empty', 'empty'] },
    { label: 'Room 104', beds: ['full', 'full', 'pending'] },
  ];

  return (
    <div className={s.occGrid}>
      {rooms.map((r) => (
        <div key={r.label} className={s.occRow}>
          <span className={s.occLabel}>{r.label}</span>
          <div className={s.occDots}>
            {r.beds.map((b, i) => (
              <span
                key={i}
                className={`${s.occDot} ${b === 'full' ? s.occDotFull : b === 'pending' ? s.occDotPending : s.occDotEmpty}`}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function RentVisual() {
  return (
    <div className={s.rentRows}>
      <div className={s.rentRow}>
        <div className={s.rentRowLeft}>
          <span className={s.rentRowName}>Amit S.</span>
          <span className={`${s.rentTag} ${s.rentTagPaid}`}>Paid</span>
        </div>
        <span className={s.rentRowAmt}>₹8,500</span>
      </div>
      <div className={s.rentRow}>
        <div className={s.rentRowLeft}>
          <span className={s.rentRowName}>Priya R.</span>
          <span className={`${s.rentTag} ${s.rentTagPending}`}>Pending</span>
        </div>
        <span className={s.rentRowAmt}>₹6,000</span>
      </div>
      <div className={s.rentRow}>
        <div className={s.rentRowLeft}>
          <span className={s.rentRowName}>Rahul K.</span>
          <span className={`${s.rentTag} ${s.rentTagPaid}`}>Paid</span>
        </div>
        <span className={s.rentRowAmt}>₹7,500</span>
      </div>
    </div>
  );
}

function TenantVisual() {
  const tenants = [
    { init: 'A', name: 'Amit Sharma', status: 'Room 101-A' },
    { init: 'P', name: 'Priya Rao', status: '₹8,000/mo' },
    { init: 'R', name: 'Rahul Kumar', status: 'Room 102-B' },
  ];

  return (
    <div className={s.tenantRows}>
      {tenants.map((t) => (
        <div key={t.name} className={s.tenantRow}>
          <span className={s.tenantAvatar}>{t.init}</span>
          <span className={s.tenantName}>{t.name}</span>
          <span className={s.tenantStatus}>{t.status}</span>
        </div>
      ))}
    </div>
  );
}

function DepositVisual() {
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>₹15,000</span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--green)', letterSpacing: '0.06em', textTransform: 'uppercase' as const }}>Refunded ₹12,500</span>
      </div>
      <div className={s.depositBar}>
        <div className={s.depositBarFill} style={{ width: '83%' }} />
      </div>
      <div className={s.depositMeta}>
        <span className={s.depositMetaText}>Deductions: ₹2,500</span>
        <span className={s.depositMetaText}>83% returned</span>
      </div>
    </>
  );
}

function PropertyVisual() {
  return (
    <div className={s.propSwitcher}>
      <div className={`${s.propItem} ${s.propItemActive}`}>
        <span className={`${s.propItemDot} ${s.propItemDotActive}`} />
        <span className={s.propItemName}>Sunrise PG</span>
        <span className={s.propItemCity}>Noida</span>
      </div>
      <div className={s.propItem}>
        <span className={s.propItemDot} />
        <span className={s.propItemName}>Green Valley PG</span>
        <span className={s.propItemCity}>Gurgaon</span>
      </div>
    </div>
  );
}

function SyncVisual() {
  return (
    <div className={s.syncVisual}>
      <div className={s.syncDevice}>
        <div className={s.syncDeviceBox}><span className={s.syncDeviceDot} /></div>
        <p className={s.syncDeviceLabel}>Web</p>
      </div>
      <span className={s.syncArrow}>⟷</span>
      <div className={s.syncDevice}>
        <div className={s.syncDeviceBoxMobile}><span className={s.syncDeviceDot} /></div>
        <p className={s.syncDeviceLabel}>Android</p>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   SCROLL REVEAL
   ══════════════════════════════════════════════════ */

function Reveal({
  children,
  className,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Respect reduced motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(el);
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${s.reveal} ${visible ? s.revealVisible : ''} ${className ?? ''}`}
      style={{ ...style, transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
