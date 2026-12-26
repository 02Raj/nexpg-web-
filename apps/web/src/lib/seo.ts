import type { Metadata } from 'next';
import { MARKETING_FAQS } from '@/content/marketing';
import { CONTACT, SHOW_PUBLIC_SUPPORT_PHONE, SOCIAL } from '@/content/contact';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE_HOME,
  GEO_ALTERNATE_NAMES,
  GEO_ENTITY_SUMMARY,
  GEO_FEATURES,
  GEO_SEARCH_PHRASES,
  SITE_NAME,
  SITE_URL,
} from '@/content/geo';

export {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE_HOME,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from '@/content/geo';

export const DEFAULT_TITLE = DEFAULT_TITLE_HOME;

export const OG_IMAGE_ALT = 'RunMyPG — PG and hostel management software for owners in India';

const INDEXABLE = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    'max-image-preview': 'large' as const,
    'max-snippet': -1,
    'max-video-preview': -1,
  },
} as const;

const NO_INDEX = {
  index: false,
  follow: false,
  nocache: true,
  googleBot: { index: false, follow: false, noimageindex: true },
} as const;

export function absoluteUrl(path = '/'): string {
  if (!path || path === '/') return SITE_URL;
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Max visible title length Google reliably shows. */
export const TITLE_MAX = 60;
const TITLE_SUFFIX = ` | ${SITE_NAME}`;

/**
 * Resolve the final <title>: append " | RunMyPG" when it fits in 60 chars,
 * otherwise use the bare title. Always absolute so the root template never double-brands.
 */
export function resolveTitle(title: string): string {
  if (title.includes(SITE_NAME)) return title;
  const branded = `${title}${TITLE_SUFFIX}`;
  return branded.length <= TITLE_MAX ? branded : title;
}

export function pageMetadata({
  title,
  description,
  path,
  index = true,
  keywords,
}: {
  title: string;
  description: string;
  path: string;
  index?: boolean;
  keywords?: string[];
}): Metadata {
  const url = absoluteUrl(path);
  const finalTitle = resolveTitle(title);

  return {
    title: { absolute: finalTitle },
    description,
    keywords,
    alternates: { canonical: url },
    robots: index ? INDEXABLE : NO_INDEX,
    openGraph: {
      title: finalTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: 'en_IN',
      type: path.startsWith('/blog/') ? 'article' : 'website',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: OG_IMAGE_ALT }],
    },
    twitter: {
      card: 'summary_large_image',
      title: finalTitle,
      description,
      images: ['/opengraph-image'],
    },
  };
}

export type Crumb = { name: string; path: string };

/** BreadcrumbList JSON-LD. Home is prepended automatically. */
export function breadcrumbJsonLd(crumbs: Crumb[]) {
  const all: Crumb[] = [{ name: 'Home', path: '/' }, ...crumbs];
  return {
    '@type': 'BreadcrumbList',
    itemListElement: all.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

/** FAQPage JSON-LD — only pass FAQs that are also rendered visibly on the page. */
export function faqPageJsonLd(faqs: { q: string; a: string }[], id?: string) {
  return {
    '@type': 'FAQPage',
    ...(id ? { '@id': id } : {}),
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  };
}

/** Wrap one or more nodes in a schema.org @graph document. */
export function jsonLdGraph(...nodes: object[]) {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

export function homeJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: [...GEO_ALTERNATE_NAMES],
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/icon-512.svg`,
        },
        description: DEFAULT_DESCRIPTION,
        knowsAbout: [...GEO_SEARCH_PHRASES],
        areaServed: { '@type': 'Country', name: 'India' },
        email: CONTACT.emails.contact,
        ...(SHOW_PUBLIC_SUPPORT_PHONE ? { telephone: CONTACT.phoneE164 } : {}),
        sameAs: [SOCIAL.instagram.url],
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            email: CONTACT.emails.support,
            ...(SHOW_PUBLIC_SUPPORT_PHONE ? { telephone: CONTACT.phoneE164 } : {}),
            availableLanguage: ['English', 'Hindi'],
            hoursAvailable: {
              '@type': 'OpeningHoursSpecification',
              dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
              opens: '00:00',
              closes: '23:59',
            },
          },
          {
            '@type': 'ContactPoint',
            contactType: 'sales',
            email: CONTACT.emails.sales,
            ...(SHOW_PUBLIC_SUPPORT_PHONE ? { telephone: CONTACT.phoneE164 } : {}),
            availableLanguage: ['English', 'Hindi'],
          },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name: SITE_NAME,
        alternateName: [...GEO_ALTERNATE_NAMES],
        url: SITE_URL,
        description: GEO_ENTITY_SUMMARY,
        inLanguage: 'en-IN',
        publisher: { '@id': `${SITE_URL}/#organization` },
        about: { '@id': `${SITE_URL}/#app` },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_URL}/#app`,
        name: SITE_NAME,
        alternateName: [...GEO_ALTERNATE_NAMES],
        url: SITE_URL,
        applicationCategory: 'BusinessApplication',
        applicationSubCategory: 'Property Management',
        operatingSystem: 'Web, Android',
        description: GEO_ENTITY_SUMMARY,
        audience: {
          '@type': 'Audience',
          audienceType: 'PG and hostel owners in India',
          geographicArea: { '@type': 'Country', name: 'India' },
        },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
        },
        isAccessibleForFree: true,
        countriesSupported: 'IN',
        featureList: GEO_FEATURES.map((f) => `${f.name} (${f.platforms})`),
        downloadUrl: `${SITE_URL}/download`,
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      faqPageJsonLd(MARKETING_FAQS, `${SITE_URL}/#faq`),
    ],
  };
}
