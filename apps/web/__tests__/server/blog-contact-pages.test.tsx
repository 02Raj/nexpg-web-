/**
 * Marketing pages render their new structure: blog post (cover, key points, table of contents,
 * FAQ + FAQPage JSON-LD, related cards) and contact (who-am-I cards, 24/7 support, Instagram).
 */
import type { ReactNode } from 'react';

jest.mock('@/components/marketing/MarketingFrame', () => ({
  MarketingFrame: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}));
jest.mock('@/api/contact', () => ({ submitContactInquiry: jest.fn() }));
jest.mock('@/lib/toast', () => ({ toast: { error: jest.fn(), success: jest.fn() } }));

import { renderToStaticMarkup } from 'react-dom/server';
import BlogPostPage from '../../app/blog/[slug]/page';
import ContactPage from '../../app/contact/page';
import PricingPage from '../../app/pricing/page';

async function renderPost(slug: string) {
  const el = await BlogPostPage({ params: Promise.resolve({ slug }) });
  return renderToStaticMarkup(el);
}

it('renders a long-form guide with cover, key points, contents, FAQ schema and related cards', async () => {
  const html = await renderPost('gst-on-pg-rent-india-20000-rule');
  expect(html).toContain('covers%2Frent-bills.jpg');
  expect(html).toContain('Quick answer / key points');
  expect(html).toContain('On this page');
  expect(html).toContain('href="#step-2-how-do-you-check-the-20-000-limit-for-each-tenant"');
  expect(html).toContain('id="step-2-how-do-you-check-the-20-000-limit-for-each-tenant"');
  expect(html).toContain('<table>');
  expect(html).toContain('Frequently asked questions');
  expect(html).toContain('"@type":"FAQPage"');
  expect(html).toContain('Related articles');
  expect(html).toContain('href="/free-tools/pg-rent-receipt-generator"');
  // markup markers never leak into the page
  expect(html).not.toMatch(/\*\*|\]\(\//);
});

it('renders older short posts with the new layout too', async () => {
  const html = await renderPost('pg-rent-collection');
  expect(html).toContain('covers%2Frent-bills.jpg');
  expect(html).not.toContain('Quick answer / key points');
  expect(html).not.toContain('"@type":"FAQPage"');
});

it('renders the contact page with audience cards, 24/7 support and Instagram', () => {
  const html = renderToStaticMarkup(ContactPage());
  expect(html).toContain('I run a PG or hostel');
  expect(html).toContain('I’m a tenant or guest');
  expect(html).toContain('Beds you manage');
  expect(html).toContain('24/7 support');
  expect(html).toContain('href="https://www.instagram.com/runmypg/"');
  expect(html).toContain('@runmypg');
  expect(html).toContain('support@runmypg.in');
});


it('renders the pricing page with the free plan, feature table, cost comparison and FAQ schema', () => {
  const html = renderToStaticMarkup(PricingPage());
  expect(html).toContain('Your whole PG, managed for');
  expect(html).toContain('₹0');
  expect(html).toContain('Feature by feature');
  expect(html).toContain('Show all 21 features');
  expect(html).toContain('RunMyPG Free vs a typical paid PG app');
  expect(html).toContain('What RunMyPG does not do');
  expect(html).toContain('"@type":"FAQPage"');
  expect(html).toContain('"price":"0"');
  expect(html).not.toMatch(/trackmypg/i);
});
