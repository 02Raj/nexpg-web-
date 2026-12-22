import fs from 'node:fs';
import path from 'node:path';
import { getBlogPosts, getPostCover, headingId, postWordCount, type BlogPost } from '@/content/blog';
import { FREE_TOOLS } from '@/content/free-tools';
import { plainBlogText } from '@/components/marketing/BlogText';

const ROOT = path.resolve(__dirname, '..');

function allText(post: BlogPost): string[] {
  const out: string[] = [...(post.keyPoints ?? []), ...(post.faqs ?? []).map((f) => f.a)];
  for (const b of post.blocks) {
    if ('text' in b) out.push(b.text);
    if ('items' in b) out.push(...b.items);
    if (b.type === 'table') out.push(...b.rows.flat());
  }
  return out;
}

function routeExists(href: string): boolean {
  const clean = href.split('#')[0].split('?')[0];
  const blogSlugs = new Set(getBlogPosts().map((p) => p.slug));
  if (clean.startsWith('/blog/')) return blogSlugs.has(clean.slice('/blog/'.length));
  if (clean.startsWith('/free-tools/')) return FREE_TOOLS.some((t) => t.path === clean);
  return fs.existsSync(path.join(ROOT, 'app', clean.replace(/^\//, ''), 'page.tsx'));
}

describe('blog content', () => {
  it('every internal link in post copy points to a real page', () => {
    for (const post of getBlogPosts()) {
      for (const text of allText(post)) {
        for (const m of text.matchAll(/\[[^\]]+\]\((\/[^)\s]*)\)/g)) {
          expect({ post: post.slug, href: m[1], ok: routeExists(m[1]) }).toMatchObject({ ok: true });
        }
      }
    }
  });

  it('every post has a cover image on disk', () => {
    for (const post of getBlogPosts()) {
      const { src, alt } = getPostCover(post);
      expect(fs.existsSync(path.join(ROOT, 'public', src))).toBe(true);
      expect(alt.length).toBeGreaterThan(10);
    }
  });

  it('section headings are unique within a post (table of contents anchors)', () => {
    for (const post of getBlogPosts()) {
      const ids = post.blocks.filter((b) => b.type === 'h2').map((b) => headingId((b as { text: string }).text));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('long-form guides carry key points, FAQs and real depth', () => {
    const deep = getBlogPosts().filter((p) => p.keyPoints?.length);
    expect(deep.length).toBeGreaterThanOrEqual(3);
    for (const post of deep) {
      expect(post.faqs?.length ?? 0).toBeGreaterThanOrEqual(4);
      expect(postWordCount(post)).toBeGreaterThan(1200);
    }
  });

  it('plain text strips bold and link markup', () => {
    expect(plainBlogText('**Bold** and [a link](/blog) here')).toBe('Bold and a link here');
  });
});
