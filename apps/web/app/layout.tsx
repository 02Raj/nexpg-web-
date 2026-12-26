import './globals.css';
import { fontClassNames } from './fonts';
import { QueryProvider } from '@/providers/QueryProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { ToastViewport } from '@/components/ToastViewport';
import { VisitTracker } from '@/components/VisitTracker';
import { IssueTracker } from '@/components/IssueTracker';
import { MetaPixel } from '@/components/MetaPixel';
import { CookieBanner } from '@/components/marketing/CookieBanner';
import type { Metadata, Viewport } from 'next';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  OG_IMAGE_ALT,
  SITE_NAME,
  SITE_URL,
} from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  category: 'technology',
  keywords: [
    'PG management software',
    'PG management software India',
    'PG and hostel management software',
    'hostel management software India',
    'hostel management app India',
    'paying guest management software',
    'PG management app India',
    'PG rent collection software',
    'PG occupancy tracking',
    'PG billing software',
    'tenant management software for PG',
    'room and bed management software',
    'PG owner dashboard',
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  manifest: '/manifest.json',
  alternates: {
    canonical: '/',
    languages: {
      'en-IN': '/',
      'x-default': '/',
    },
    types: {
      'text/plain': '/llms.txt',
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: OG_IMAGE_ALT }],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon', type: 'image/png', sizes: '32x32' },
    ],
    apple: [{ url: '/apple-icon', type: 'image/png', sizes: '180x180' }],
    shortcut: '/favicon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: SITE_NAME,
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#16302B',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={fontClassNames}>
      <body>
        <QueryProvider>
          <AuthProvider>
            <VisitTracker />
            <IssueTracker />
            <MetaPixel />
            {children}
            <CookieBanner />
            <ToastViewport />
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
