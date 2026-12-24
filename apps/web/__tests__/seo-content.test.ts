import { getBlogPosts, getPostLinks, getPostSeoDescription, getPostSeoTitle } from '@/content/blog';
import { getCityGuides } from '@/content/cities';
import { FEATURES_HUB, FEATURE_PAGES, featurePath } from '@/content/features';
import { FREE_TOOLS, FREE_TOOLS_HUB } from '@/content/free-tools';
import { buildLlmsFullTxt, buildLlmsTxt, DEFAULT_DESCRIPTION, DEFAULT_TITLE_HOME, GEO_KEY_PAGES } from '@/content/geo';
import { MARKETING_FAQS } from '@/content/marketing';
import { getSolutionPages } from '@/content/solutions';
import { breadcrumbJsonLd, homeJsonLd, pageMetadata, resolveTitle, TITLE_MAX } from '@/lib/seo';

const DESC_MIN = 120;
const DESC_MAX = 158;

type Snippet = { where: string; title: string; description: string };

const snippets: Snippet[] = [
  { where: 'home', title: DEFAULT_TITLE_HOME, description: DEFAULT_DESCRIPTION },
  { where: 'free-tools hub', title: FREE_TOOLS_HUB.seoTitle, description: FREE_TOOLS_HUB.description },
  { where: FEATURES_HUB.path, title: FEATURES_HUB.title, description: FEATURES_HUB.description },
  ...FEATURE_PAGES.map((p) => ({ where: featurePath(p.slug), title: p.title, description: p.description })),
  ...getSolutionPages().map((p) => ({ where: p.path, title: p.title, description: p.description })),
  ...FREE_TOOLS.map((t) => ({ where: t.path, title: t.seoTitle, description: t.description })),
  ...getCityGuides().map((c) => ({ where: `/cities/${c.slug}`, title: c.title, description: c.description })),
  ...getBlogPosts().map((p) => ({
    where: `/blog/${p.slug}`,
    title: getPostSeoTitle(p),
    description: getPostSeoDescription(p),
  })),
];

describe('search snippets', () => {
  it.each(snippets)('$where has a final <title> ≤ 60 chars', ({ title }) => {
    expect(resolveTitle(title).length).toBeLessThanOrEqual(TITLE_MAX);
  });

  it.each(snippets)('$where has a meta description of 120–158 chars', ({ description }) => {
    expect(description.length).toBeGreaterThanOrEqual(DESC_MIN);
    expect(description.length).toBeLessThanOrEqual(DESC_MAX);
  });

  it('has unique final titles', () => {
    const titles = snippets.map((s) => resolveTitle(s.title));
    expect(new Set(titles).size).toBe(titles.length);
  });
});

describe('pageMetadata', () => {
  it('appends the brand only when it fits and always sets an absolute canonical', () => {
    const short = pageMetadata({ title: 'Short title', description: 'x', path: '/a' });
    expect(short.title).toEqual({ absolute: 'Short title | RunMyPG' });
    expect(short.alternates?.canonical).toBe('https://www.runmypg.in/a');

    const long = pageMetadata({ title: 'A'.repeat(55), description: 'x', path: '/' });
    expect(long.title).toEqual({ absolute: 'A'.repeat(55) });
    expect(long.alternates?.canonical).toBe('https://www.runmypg.in');
  });
});

describe('internal links', () => {
  const solutionPaths = new Set(getSolutionPages().map((p) => p.path));
  const toolSlugs = new Set(FREE_TOOLS.map((t) => t.slug));
  const blogSlugs = new Set(getBlogPosts().map((p) => p.slug));
  const citySlugs = new Set(getCityGuides().map((c) => c.slug));

  it('solution pages reference existing posts, cities and tools', () => {
    for (const page of getSolutionPages()) {
      page.relatedBlog.forEach((slug) => expect(blogSlugs).toContain(slug));
      page.relatedCities.forEach((slug) => expect(citySlugs).toContain(slug));
      page.relatedTools.forEach((slug) => expect(toolSlugs).toContain(slug));
      expect(page.answer.split(/(?<=\.)\s/).length).toBeLessThanOrEqual(2);
    }
  });

  it('every blog post links to a real solution page and free tool', () => {
    for (const post of getBlogPosts()) {
      const links = getPostLinks(post.slug);
      expect(solutionPaths).toContain(links.solution.href);
      expect(toolSlugs).toContain(links.tool);
    }
  });

  it('city guides link to existing nearby cities', () => {
    for (const city of getCityGuides()) {
      city.related.forEach((slug) => expect(citySlugs).toContain(slug));
    }
  });
});

describe('structured data', () => {
  it('home JSON-LD has Organization, SoftwareApplication and a FAQPage matching visible FAQs', () => {
    const graph = homeJsonLd()['@graph'] as { '@type': string; mainEntity?: { name: string }[] }[];
    const types = graph.map((n) => n['@type']);
    expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite', 'SoftwareApplication', 'FAQPage']));
    const faq = graph.find((n) => n['@type'] === 'FAQPage')!;
    expect(faq.mainEntity!.map((q) => q.name)).toEqual(MARKETING_FAQS.map((f) => f.q));
  });

  it('breadcrumbs start at Home with absolute URLs', () => {
    const crumbs = breadcrumbJsonLd([{ name: 'Blog', path: '/blog' }]);
    expect(crumbs.itemListElement[0]).toMatchObject({ position: 1, name: 'Home', item: 'https://www.runmypg.in' });
    expect(crumbs.itemListElement[1]).toMatchObject({ position: 2, item: 'https://www.runmypg.in/blog' });
  });
});

describe('llms.txt', () => {
  it('lists every key page, every tool and every city on the canonical domain', () => {
    const txt = buildLlmsTxt();
    GEO_KEY_PAGES.forEach((p) => expect(txt).toContain(p.path === '/' ? 'https://www.runmypg.in)' : `https://www.runmypg.in${p.path})`));
    FREE_TOOLS.forEach((t) => expect(txt).toContain(`https://www.runmypg.in${t.path}`));
    getCityGuides().forEach((c) => expect(txt).toContain(`https://www.runmypg.in/cities/${c.slug}`));
    expect(txt).not.toMatch(/runmypg\.in\/\//);
  });

  it('states scope limits so assistants do not over-claim', () => {
    const full = buildLlmsFullTxt();
    expect(full).toContain('Not a payment gateway');
    expect(full).toContain('Does not send automatic WhatsApp');
  });
});
