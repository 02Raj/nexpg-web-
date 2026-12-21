import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

/** Owner console, auth and admin — keep out of search and AI crawlers. */
const DISALLOW = [
  '/dashboard',
  '/beds',
  '/bills',
  '/guests',
  '/reports',
  '/tenant/',
  '/pay/',
  '/statement/',
  '/tenants',
  '/tickets',
  '/tools',
  '/setup',
  '/more',
  '/feedback',
  '/welcome',
  '/platform',
  '/auth',
  '/login',
  '/forgot-password',
  '/cookies/preferences',
  '/api/',
];

/**
 * Generative / answer-engine crawlers get the same public rules as everyone,
 * so marketing pages, /llms.txt and /llms-full.txt stay citable.
 */
const AI_USER_AGENTS = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'PerplexityBot',
  'Perplexity-User',
  'ClaudeBot',
  'Claude-User',
  'Claude-SearchBot',
  'anthropic-ai',
  'Google-Extended',
  'Applebot-Extended',
  'Bingbot',
];

export default function robots(): MetadataRoute.Robots {
  const publicRule = {
    allow: ['/', '/llms.txt', '/llms-full.txt'],
    disallow: DISALLOW,
  };

  return {
    rules: [
      { userAgent: '*', ...publicRule },
      ...AI_USER_AGENTS.map((userAgent) => ({ userAgent, ...publicRule })),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
