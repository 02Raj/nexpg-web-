'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BLOG_CATEGORIES, getBlogPosts, getPostCover, prettyPostDate, type BlogCategory } from '@/content/blog';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import b from './blog.module.css';

export function BlogIndex() {
  const posts = getBlogPosts();
  const [filter, setFilter] = useState<(typeof BLOG_CATEGORIES)[number]>('All');

  const visible = useMemo(() => {
    if (filter === 'All') return posts;
    return posts.filter((p) => p.category === (filter as BlogCategory));
  }, [filter, posts]);

  return (
    <MarketingFrame navScrolled>
      <div className={b.page}>
        <header className={b.hero}>
          <p className={b.kicker}>Resources</p>
          <h1 className={b.title}>RunMyPG Blog</h1>
          <p className={b.lead}>
            Guides for Indian PG and hostel owners — occupancy, rent collection, deposits and software
            that stays out of the way.
          </p>
        </header>

        <div className={b.filters} role="tablist" aria-label="Blog categories">
          {BLOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filter === cat}
              className={`${b.filter} ${filter === cat ? b.filterOn : ''}`}
              onClick={() => setFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className={b.grid}>
          {visible.map((post, i) => {
            const cover = getPostCover(post);
            return (
              <Link key={post.slug} href={`/blog/${post.slug}`} className={b.pcard}>
                <div className={b.cardImgWrap}>
                  <Image
                    src={cover.src}
                    alt=""
                    width={800}
                    height={450}
                    priority={i < 3}
                    sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 360px"
                    className={b.cardImg}
                  />
                  <span className={b.cardPill}>{post.category}</span>
                </div>
                <div className={b.cardBody}>
                  <p className={b.pcardMeta}>
                    {prettyPostDate(post.date)} · {post.readMins} min read
                  </p>
                  <h2 className={b.pcardTitle}>{post.title}</h2>
                  <p className={b.pcardDesc}>{post.description}</p>
                  <span className={b.pcardMore}>Read more →</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </MarketingFrame>
  );
}
