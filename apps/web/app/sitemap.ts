import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';
import { getBlogPosts } from '@/content/blog';
import { getCityGuides } from '@/content/cities';
import { getSolutionPages } from '@/content/solutions';
import { FEATURES_HUB, FEATURE_PAGES, featurePath } from '@/content/features';
import { FREE_TOOLS, FREE_TOOLS_HUB } from '@/content/free-tools';

/** Bump when marketing copy changes materially. Avoids a fresh lastmod on every deploy. */
const CONTENT_UPDATED = new Date('2026-12-07');
const FEATURES_UPDATED = new Date('2026-12-22');

type Entry = MetadataRoute.Sitemap[number];

const entry = (
  path: string,
  priority: number,
  changeFrequency: Entry['changeFrequency'],
  lastModified: Date = CONTENT_UPDATED,
): Entry => ({
  url: path === '/' ? SITE_URL : `${SITE_URL}${path}`,
  lastModified,
  changeFrequency,
  priority,
});

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    entry('/', 1, 'weekly'),
    ...getSolutionPages().map((page) => entry(page.path, 0.9, 'weekly')),
    entry(FEATURES_HUB.path, 0.9, 'monthly', FEATURES_UPDATED),
    ...FEATURE_PAGES.map((page) => entry(featurePath(page.slug), 0.8, 'monthly', FEATURES_UPDATED)),
    entry('/pricing', 0.9, 'monthly'),
    entry('/trackmypg-alternative', 0.85, 'monthly'),
    entry('/demo', 0.85, 'monthly'),
    entry('/signup', 0.85, 'monthly'),
    entry('/download', 0.8, 'monthly'),
    entry(FREE_TOOLS_HUB.path, 0.85, 'weekly'),
    ...FREE_TOOLS.map((tool) => entry(tool.path, 0.8, 'monthly')),
    entry('/blog', 0.8, 'weekly'),
    entry('/cities', 0.8, 'monthly'),
    entry('/help', 0.7, 'monthly'),
    entry('/about', 0.65, 'monthly'),
    entry('/contact', 0.6, 'yearly'),
    entry('/privacy', 0.3, 'yearly'),
    entry('/terms', 0.3, 'yearly'),
    entry('/refund', 0.25, 'yearly'),
    entry('/cookies', 0.2, 'yearly'),
    ...getCityGuides().map((city) => entry(`/cities/${city.slug}`, 0.7, 'monthly')),
    ...getBlogPosts().map((post) => entry(`/blog/${post.slug}`, 0.7, 'monthly', new Date(post.date))),
  ];
}
