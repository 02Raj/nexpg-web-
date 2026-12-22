import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/JsonLd';
import { BlogText, plainBlogText } from '@/components/marketing/BlogText';
import { MarketingFrame } from '@/components/marketing/MarketingFrame';
import { InlineCta, SIGNUP_HREF } from '@/components/marketing/ConversionBlocks';
import {
  getBlogPost,
  getBlogPosts,
  getPostCover,
  getPostLinks,
  getPostSeoDescription,
  getPostSeoTitle,
  getRelatedPosts,
  headingId,
  prettyPostDate,
  type BlogBlock,
} from '@/content/blog';
import { getFreeTool } from '@/content/free-tools';
import { breadcrumbJsonLd, faqPageJsonLd, pageMetadata, SITE_NAME, SITE_URL } from '@/lib/seo';
import b from '../blog.module.css';
import { ShareRow } from './ShareRow';

type Params = { slug: string };

export function generateStaticParams() {
  return getBlogPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) return {};
  return pageMetadata({
    title: getPostSeoTitle(post),
    description: getPostSeoDescription(post),
    path: `/blog/${post.slug}`,
  });
}

function Block({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case 'h2':
      return <h2 id={headingId(block.text)}>{block.text}</h2>;
    case 'h3':
      return <h3>{block.text}</h3>;
    case 'ul':
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>
              <BlogText text={item} />
            </li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol>
          {block.items.map((item) => (
            <li key={item}>
              <BlogText text={item} />
            </li>
          ))}
        </ol>
      );
    case 'checklist':
      return (
        <ul className={b.checklist}>
          {block.items.map((item) => (
            <li key={item}>
              <BlogText text={item} />
            </li>
          ))}
        </ul>
      );
    case 'note':
      return (
        <p className={b.note}>
          <BlogText text={block.text} />
        </p>
      );
    case 'table':
      return (
        <div className={b.tableWrap}>
          <table>
            <thead>
              <tr>
                {block.head.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j}>
                      <BlogText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    default:
      return (
        <p>
          <BlogText text={block.text} />
        </p>
      );
  }
}

export default async function BlogPostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = getBlogPost(slug);
  if (!post) notFound();

  const url = `${SITE_URL}/blog/${post.slug}`;
  const related = getRelatedPosts(post.slug, 3);
  const links = getPostLinks(post.slug);
  const tool = getFreeTool(links.tool);
  const cover = getPostCover(post);
  const toc = post.blocks.filter((x): x is Extract<BlogBlock, { type: 'h2' }> => x.type === 'h2');
  const faqs = (post.faqs ?? []).map((f) => ({ q: f.q, a: plainBlogText(f.a) }));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumbJsonLd([
        { name: 'Blog', path: '/blog' },
        { name: post.title, path: `/blog/${post.slug}` },
      ]),
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: getPostSeoDescription(post),
        datePublished: post.date,
        dateModified: post.date,
        inLanguage: 'en-IN',
        mainEntityOfPage: url,
        image: `${SITE_URL}${cover.src}`,
        author: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: SITE_URL,
          logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.svg` },
        },
      },
      ...(faqs.length ? [faqPageJsonLd(faqs, `${url}#faq`)] : []),
      ...(post.slug === 'track-pg-occupancy'
        ? [
            {
              '@type': 'HowTo',
              name: 'How to track PG occupancy without walking every floor',
              description: post.description,
              step: [
                {
                  '@type': 'HowToStep',
                  position: 1,
                  name: 'Keep one bed map',
                  text: 'List rooms, then beds. Mark each bed occupied or empty. Do not keep a separate WhatsApp occupancy chat as the source of truth.',
                },
                {
                  '@type': 'HowToStep',
                  position: 2,
                  name: 'Update the same day as move-in or checkout',
                  text: 'Update occupancy the day someone moves in or out so the map cannot drift from the building.',
                },
                {
                  '@type': 'HowToStep',
                  position: 3,
                  name: 'Use the same data on phone and laptop',
                  text: 'Check occupancy on site and plan filling vacancies at the desk on one system — web and Android with the same login.',
                },
              ],
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <MarketingFrame navScrolled>
        <article className={b.page}>
          <div className={b.postHead}>
            <nav className={b.crumbs} aria-label="Breadcrumb">
              <Link href="/">Home</Link>
              <span aria-hidden="true">›</span>
              <Link href="/blog">Blog</Link>
              <span aria-hidden="true">›</span>
              <span>{post.category}</span>
            </nav>
            <p className={b.pill}>{post.category}</p>
            <h1 className={b.articleTitle}>{post.title}</h1>
            <p className={b.postMeta}>
              <time dateTime={post.date}>{prettyPostDate(post.date)}</time>
              <span aria-hidden="true">·</span>
              <span>{post.readMins} min read</span>
              <span aria-hidden="true">·</span>
              <span>By the {SITE_NAME} team</span>
            </p>
            <div className={b.coverWrap}>
              <Image
                src={cover.src}
                alt={cover.alt}
                width={1600}
                height={900}
                priority
                sizes="(max-width: 1100px) 100vw, 1100px"
                className={b.coverImg}
              />
            </div>
          </div>

          <div className={b.postGrid}>
            {toc.length > 2 ? (
              <aside className={b.toc} aria-label="On this page">
                <p className={b.sideTitle}>On this page</p>
                <ol>
                  {toc.map((h) => (
                    <li key={h.text}>
                      <a href={`#${headingId(h.text)}`}>{h.text}</a>
                    </li>
                  ))}
                  {faqs.length ? (
                    <li>
                      <a href="#faq">Frequently asked questions</a>
                    </li>
                  ) : null}
                </ol>
              </aside>
            ) : (
              <div className={b.toc} aria-hidden="true" />
            )}

            <div className={b.postBody}>
              <p className={b.articleLead}>{post.description}</p>

              {post.keyPoints?.length ? (
                <section className={b.keyBox} aria-label="Quick answer">
                  <p className={b.keyTitle}>Quick answer / key points</p>
                  <ul className={b.checklist}>
                    {post.keyPoints.map((k) => (
                      <li key={k}>
                        <BlogText text={k} />
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              <div className={b.prose}>
                {post.blocks.map((block, i) => (
                  <Block key={i} block={block} />
                ))}
              </div>

              {faqs.length ? (
                <section className={b.faq} id="faq" aria-labelledby="faq-title">
                  <p className={b.kicker}>FAQ</p>
                  <h2 id="faq-title" className={b.faqTitle}>
                    Frequently asked questions
                  </h2>
                  {post.faqs!.map((f) => (
                    <details key={f.q} className={b.faqItem}>
                      <summary>{f.q}</summary>
                      <p>
                        <BlogText text={f.a} />
                      </p>
                    </details>
                  ))}
                </section>
              ) : null}

              <InlineCta />

              <p className={b.relatedKicker}>Next steps</p>
              <div className={b.relatedList}>
                <Link href={links.solution.href}>{links.solution.label}</Link>
                <Link href={tool.path}>Free tool: {tool.shortName}</Link>
                <Link href="/download" prefetch={false}>
                  Get the Android app
                </Link>
              </div>
            </div>

            <aside className={b.side}>
              <div className={b.sideCard}>
                <p className={b.sideCardTitle}>Run your PG on one screen</p>
                <p className={b.sideCardBody}>
                  Beds, tenants, rent bills, receipts and deposits — on the web and on Android. Free to start.
                </p>
                <Link href={SIGNUP_HREF} className={b.sideCardBtn}>
                  Start free →
                </Link>
                <ul className={b.sideTicks}>
                  <li>Rent bills and WhatsApp reminders</li>
                  <li>Bed map with vacant beds</li>
                  <li>Deposits and move-out settlement</li>
                </ul>
              </div>
              <ShareRow url={url} title={post.title} />
            </aside>
          </div>

          {related.length > 0 ? (
            <section className={b.relatedWrap} aria-labelledby="related-title">
              <h2 id="related-title" className={b.relatedTitle}>
                Related articles
              </h2>
              <div className={b.grid}>
                {related.map((item) => {
                  const c = getPostCover(item);
                  return (
                    <Link key={item.slug} href={`/blog/${item.slug}`} className={b.pcard}>
                      <div className={b.cardImgWrap}>
                        <Image src={c.src} alt="" width={800} height={450} sizes="(max-width: 640px) 100vw, 360px" className={b.cardImg} />
                        <span className={b.cardPill}>{item.category}</span>
                      </div>
                      <div className={b.cardBody}>
                        <p className={b.pcardMeta}>
                          {prettyPostDate(item.date)} · {item.readMins} min read
                        </p>
                        <h3 className={b.pcardTitle}>{item.title}</h3>
                        <span className={b.pcardMore}>Read more →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}
        </article>
      </MarketingFrame>
    </>
  );
}
