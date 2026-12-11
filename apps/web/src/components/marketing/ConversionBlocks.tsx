import Link from 'next/link';
import { EXCEL_COMPARISON, WORKFLOW_STEPS } from '@/content/marketing';
import { FREE_TOOLS, type FreeTool } from '@/content/free-tools';
import c from './conversion.module.css';

/**
 * Shared, hook-free conversion sections for marketing pages.
 * Safe to render from server components and from 'use client' pages.
 */

export const SIGNUP_HREF = '/signup';
export const ANDROID_HREF = '/download';
export const TOOLS_HREF = '/free-tools';

type CtaProps = {
  /** Logged-in visitors go to the dashboard instead of signup. */
  primaryHref?: string;
  primaryLabel?: string;
};

export function PrimaryCtas({
  primaryHref = SIGNUP_HREF,
  primaryLabel = 'Start free — no card',
  showTools = true,
}: CtaProps & { showTools?: boolean }) {
  return (
    <div className={c.ctaRow}>
      <Link href={primaryHref} className={c.btnPrimary}>
        {primaryLabel}
      </Link>
      <Link href={ANDROID_HREF} prefetch={false} className={c.btnSecondary}>
        Get the Android app
      </Link>
      {showTools ? (
        <Link href={TOOLS_HREF} className={c.btnGhost}>
          Try free tools
        </Link>
      ) : null}
    </div>
  );
}

export function PlatformSync({ primaryHref, primaryLabel, headingId = 'sync-heading' }: CtaProps & { headingId?: string }) {
  return (
    <section className={c.section} aria-labelledby={headingId}>
      <div className={c.inner}>
        <p className={c.kicker}>Web + Android, one account</p>
        <h2 id={headingId} className={c.title}>
          Does RunMyPG work on both web and Android?
        </h2>
        <p className={c.lead}>
          Yes. The web console and the Android app use the same login and the same data, so a bill you mark paid at the
          gate shows as paid on the laptop at home.
        </p>
        <div className={c.syncGrid}>
          <div className={c.syncCard}>
            <span className={`${c.syncTag} ${c.syncTagWeb}`}>Web console · at the desk</span>
            <h3>Set up and reconcile</h3>
            <ul>
              <li>Property, rooms and beds setup</li>
              <li>Generate the month’s bills</li>
              <li>Reports with CSV export</li>
              <li>Bulk tenant import from Excel (CSV)</li>
            </ul>
          </div>
          <div className={c.syncBridge} aria-hidden="true">
            <span className={c.syncBridgeIcon}>⇄</span>
            Same data
          </div>
          <div className={c.syncCard}>
            <span className={c.syncTag}>Android app · at the property</span>
            <h3>Check and update on site</h3>
            <ul>
              <li>Which beds are empty right now</li>
              <li>Add a tenant from an empty bed</li>
              <li>Add electricity, mark rent paid</li>
              <li>Send a WhatsApp rent reminder</li>
            </ul>
          </div>
        </div>
        <p className={c.syncFoot}>
          Beds, tenants, bills, deposits, tickets and short stays work on both. You can use only the website — the app
          is optional.
        </p>
        <PrimaryCtas primaryHref={primaryHref} primaryLabel={primaryLabel} showTools={false} />
      </div>
    </section>
  );
}

export function WorkflowSteps({
  primaryHref,
  primaryLabel,
  headingId = 'workflow-heading',
  alt,
}: CtaProps & { headingId?: string; alt?: boolean }) {
  return (
    <section id="how-it-works" className={alt ? c.sectionAlt : c.section} aria-labelledby={headingId}>
      <div className={c.inner}>
        <p className={c.kicker}>How it works</p>
        <h2 id={headingId} className={c.title}>
          How do I start managing my PG on RunMyPG?
        </h2>
        <p className={c.lead}>
          From signup to your first tenant in about three minutes. Sign up, confirm your email with one tap, and a
          guided setup walks you through your PG, rooms and beds — then you run the month from one list.
        </p>
        <ol className={c.steps}>
          {WORKFLOW_STEPS.map((step) => (
            <li key={step.title} className={c.step}>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
              <span className={c.stepWhere}>{step.where}</span>
            </li>
          ))}
        </ol>
        <PrimaryCtas primaryHref={primaryHref} primaryLabel={primaryLabel} showTools={false} />
      </div>
    </section>
  );
}

export function ExcelComparison({
  primaryHref,
  primaryLabel,
  headingId = 'excel-heading',
  alt,
}: CtaProps & { headingId?: string; alt?: boolean }) {
  return (
    <section id="excel-vs-runmypg" className={alt ? c.sectionAlt : c.section} aria-labelledby={headingId}>
      <div className={c.inner}>
        <p className={c.kicker}>Excel vs RunMyPG</p>
        <h2 id={headingId} className={c.title}>
          Is RunMyPG better than Excel for running a PG?
        </h2>
        <p className={c.lead}>
          For most PGs past a handful of beds, yes. Excel is only correct when someone updates every tab each night;
          RunMyPG ties each tenant to a bed and each bill to the tenant, on web and Android.
        </p>
        <div className={c.tableWrap}>
          <table className={c.table}>
            <caption>Everyday PG tasks: Excel + WhatsApp compared with RunMyPG</caption>
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col">Excel + WhatsApp</th>
                <th scope="col">RunMyPG</th>
              </tr>
            </thead>
            <tbody>
              {EXCEL_COMPARISON.map((row) => (
                <tr key={row.task}>
                  <th scope="row">{row.task}</th>
                  <td className={c.colExcel}>{row.excel}</td>
                  <td className={c.colUs}>
                    <span className={c.check} aria-hidden="true">
                      ✓
                    </span>
                    {row.runmypg}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={c.ctaRow}>
          <Link href={primaryHref ?? SIGNUP_HREF} className={c.btnPrimary}>
            {primaryLabel ?? 'Move off Excel — free'}
          </Link>
          <Link href="/blog/excel-vs-pg-software" className={c.btnGhost}>
            Read: Excel vs PG software
          </Link>
        </div>
      </div>
    </section>
  );
}

export function FreeToolsStrip({
  slugs,
  title = 'Free tools for PG owners — no signup',
  lead = 'Rent receipts, electricity splits, WhatsApp reminders and deposit settlements you can use right now, on any phone.',
  headingId = 'free-tools-heading',
  alt,
  excludeSlug,
}: {
  slugs?: string[];
  title?: string;
  lead?: string;
  headingId?: string;
  alt?: boolean;
  excludeSlug?: string;
}) {
  const tools: FreeTool[] = (slugs ? FREE_TOOLS.filter((t) => slugs.includes(t.slug)) : FREE_TOOLS).filter(
    (t) => t.slug !== excludeSlug,
  );
  if (!tools.length) return null;
  return (
    <section className={alt ? c.sectionAlt : c.section} aria-labelledby={headingId}>
      <div className={c.inner}>
        <p className={c.kicker}>Free PG owner tools</p>
        <h2 id={headingId} className={c.title}>
          {title}
        </h2>
        <p className={c.lead}>{lead}</p>
        <div className={c.toolGrid}>
          {tools.map((tool) => (
            <Link key={tool.slug} href={tool.path} className={c.toolCard}>
              <span className={c.toolTag}>{tool.tag}</span>
              <h3 className={c.toolName}>{tool.shortName}</h3>
              <p className={c.toolDesc}>{tool.cardDesc}</p>
              <span className={c.toolMore}>{tool.cta}</span>
            </Link>
          ))}
        </div>
        <Link href={TOOLS_HREF} className={c.btnGhost}>
          See all free tools
        </Link>
      </div>
    </section>
  );
}

export function CtaBand({
  title = 'Run your PG from one list, on web and Android.',
  body = 'Beds, tenants, bills, electricity and deposits in one owner account. Free while in beta — no credit card.',
  primaryHref,
  primaryLabel,
}: CtaProps & { title?: string; body?: string }) {
  return (
    <section className={c.band} aria-label="Get started with RunMyPG">
      <div className={c.bandInner}>
        <div>
          <p className={c.bandTitle}>{title}</p>
          <p className={c.bandBody}>{body}</p>
        </div>
        <PrimaryCtas primaryHref={primaryHref} primaryLabel={primaryLabel} />
      </div>
    </section>
  );
}

/** Compact CTA box for inside long-form articles. */
export function InlineCta({
  title = 'Track this in RunMyPG — free',
  body = 'Beds, tenants, rent bills, electricity and deposits in one owner account on web and Android.',
}: {
  title?: string;
  body?: string;
}) {
  return (
    <aside className={c.inlineCta} aria-label="Try RunMyPG">
      <p className={c.inlineTitle}>{title}</p>
      <p>{body}</p>
      <PrimaryCtas showTools={false} />
    </aside>
  );
}

/** Visible FAQ list. Pair with faqPageJsonLd() using the same array. */
export function FaqList({
  faqs,
  title = 'Frequently asked questions',
  headingId = 'faq-heading',
  kicker = 'FAQ',
  alt,
}: {
  faqs: { q: string; a: string }[];
  title?: string;
  headingId?: string;
  kicker?: string;
  alt?: boolean;
}) {
  if (!faqs.length) return null;
  return (
    <section className={alt ? c.sectionAlt : c.section} aria-labelledby={headingId}>
      <div className={c.innerNarrow}>
        <p className={c.kicker}>{kicker}</p>
        <h2 id={headingId} className={c.title}>
          {title}
        </h2>
        <div className={c.faqList}>
          {faqs.map((faq) => (
            <div key={faq.q} className={c.faqItem}>
              <h3>{faq.q}</h3>
              <p>{faq.a}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Mobile-only sticky signup + Android bar. */
export function StickyMobileCta({ primaryHref = SIGNUP_HREF, primaryLabel = 'Start free' }: CtaProps) {
  return (
    <>
      <div className={c.stickySpacer} aria-hidden="true" />
      <div className={c.stickyBar}>
        <Link href={primaryHref} className={c.btnPrimary}>
          {primaryLabel}
        </Link>
        <Link href={ANDROID_HREF} prefetch={false} className={c.btnSecondary}>
          Android app
        </Link>
      </div>
    </>
  );
}

export const conversionStyles = c;
