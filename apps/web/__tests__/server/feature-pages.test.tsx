/** /features and /features/[slug]: one page per shipped feature, valid links, schema and honest copy. */
import type { ReactNode } from 'react';

jest.mock('@/components/marketing/MarketingFrame', () => ({
  MarketingFrame: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

import { renderToStaticMarkup } from 'react-dom/server';
import FeatureDetailPage, { generateStaticParams } from '../../app/features/[slug]/page';
import FeaturesPage from '../../app/features/page';
import sitemap from '../../app/sitemap';
import { getBlogPost } from '@/content/blog';
import { BUILT_FOR_INDIA, FEATURE_PAGES, getFeaturePage } from '@/content/features';
import { FREE_TOOLS } from '@/content/free-tools';
import { GEO_FEATURES } from '@/content/geo';
import { FEATURE_GROUPS } from '@/content/pricing';
import { getSolutionPages } from '@/content/solutions';
import { FEATURE_ICONS } from '@/components/marketing/feature-icons';

it('has exactly one page per shipped feature, in the same group as the pricing page', () => {
  expect(FEATURE_PAGES.map((p) => p.name).sort()).toEqual(GEO_FEATURES.map((g) => g.name).sort());
  expect(new Set(FEATURE_PAGES.map((p) => p.slug)).size).toBe(FEATURE_PAGES.length);
  for (const p of FEATURE_PAGES) {
    expect(FEATURE_GROUPS.find((g) => g.id === p.group)?.features).toContain(p.name);
    expect(FEATURE_ICONS[p.slug]).toBeDefined();
  }
});

it.each(FEATURE_PAGES.map((p) => [p.slug, p] as const))('%s only links to pages that exist', (_slug, p) => {
  p.related.forEach((s) => expect(getFeaturePage(s)).toBeDefined());
  expect(p.related).not.toContain(p.slug);
  p.blog.forEach((s) => expect(getBlogPost(s)).toBeDefined());
  expect(FREE_TOOLS.map((t) => t.slug)).toContain(p.tool);
  expect(getSolutionPages().map((s) => s.path)).toContain(p.solution);
  expect(p.answer.split(/(?<=\.)\s/).length).toBeLessThanOrEqual(2);
  expect(JSON.stringify(p)).not.toMatch(/trackmypg|forever|lifetime/i);
});

it('renders the hub with every feature and the India section', () => {
  const html = renderToStaticMarkup(FeaturesPage());
  FEATURE_PAGES.forEach((p) => expect(html).toContain(`href="/features/${p.slug}"`));
  BUILT_FOR_INDIA.forEach((b) => expect(getFeaturePage(b.slug)).toBeDefined());
  expect(html).toContain('Built around how Indian PGs actually work');
  expect(html).toContain('"@type":"FAQPage"');
});

it('renders every detail page with steps, comparison, limits and FAQ schema', async () => {
  for (const { slug } of generateStaticParams()) {
    const html = renderToStaticMarkup(await FeatureDetailPage({ params: Promise.resolve({ slug }) }));
    expect(html.match(/<h1/g)).toHaveLength(1);
    for (const text of ['How it works', 'Good to know.', 'Common questions', 'Works well with', '"@type":"FAQPage"']) {
      expect(html).toContain(text);
    }
  }
});

it('lists every feature page in the sitemap', () => {
  const urls = sitemap().map((e) => e.url);
  expect(urls).toContain('https://www.runmypg.in/features');
  FEATURE_PAGES.forEach((p) => expect(urls).toContain(`https://www.runmypg.in/features/${p.slug}`));
});
