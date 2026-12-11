import { JsonLd } from '@/components/JsonLd';
import { CtaBand, WorkflowSteps } from '@/components/marketing/ConversionBlocks';
import { InteractiveDemo } from '@/components/marketing/InteractiveDemo';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import c from '@/components/marketing/conversion.module.css';
import { breadcrumbJsonLd, jsonLdGraph, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Interactive Demo — Try PG Management Software Free',
  description:
    'Try RunMyPG on a sample PG without signing up: check tenants into beds, add electricity, send WhatsApp rent reminders, mark rent paid, track expenses and profit.',
  path: '/demo',
  keywords: ['pg management software demo', 'hostel software demo', 'pg software free trial', 'pg rent tracking demo'],
});

export default function DemoPage() {
  return (
    <MarketingFrame navScrolled>
      <JsonLd data={jsonLdGraph(breadcrumbJsonLd([{ name: 'Interactive demo', path: '/demo' }]))} />
      <main>
        <section className={c.section} style={{ paddingTop: 120 }} aria-labelledby="demo-page-heading">
          <div className={c.inner}>
            <p className={c.kicker}>Interactive demo · no signup</p>
            <h1 id="demo-page-heading" className={c.title}>
              Run a sample PG for two minutes.
            </h1>
            <p className={c.lead}>
              Everything here is clickable and works like the real owner console — on sample data, so nothing is saved.
              Follow the checklist, or just explore.
            </p>
            <InteractiveDemo />
          </div>
        </section>
        <WorkflowSteps alt headingId="demo-workflow-heading" />
        <CtaBand
          title="Ready to run your own PG this way?"
          body="Create a free account and set up your PG, rooms and beds in about three minutes. No credit card."
          primaryHref="/signup"
          primaryLabel="Create free account →"
        />
      </main>
    </MarketingFrame>
  );
}
