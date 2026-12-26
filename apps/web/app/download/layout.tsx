import { JsonLd } from '@/components/JsonLd';
import { SITE_URL, breadcrumbJsonLd, jsonLdGraph, pageMetadata } from '@/lib/seo';

const DESCRIPTION =
  'Get the RunMyPG Android app for Indian PG and hostel owners. Check bed occupancy, mark rent paid and send reminders from your phone. Free to use.';

export const metadata = pageMetadata({
  title: 'PG & Hostel Management App India (Android)',
  description: DESCRIPTION,
  path: '/download',
  keywords: [
    'PG management app India',
    'PG and hostel management app',
    'hostel management app India',
    'pg owner app india',
    'pg management app android',
    'paying guest owner app',
    'hostel owner app india',
    'pg rent collection app india',
    'pg occupancy tracking app',
  ],
});

const jsonLd = jsonLdGraph(breadcrumbJsonLd([{ name: 'Android app', path: '/download' }]), {
  '@type': 'MobileApplication',
  '@id': `${SITE_URL}/download#android`,
  name: 'RunMyPG for Android',
  operatingSystem: 'Android',
  applicationCategory: 'BusinessApplication',
  description: DESCRIPTION,
  url: `${SITE_URL}/download`,
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
  isPartOf: { '@id': `${SITE_URL}/#app` },
  publisher: { '@id': `${SITE_URL}/#organization` },
});

export default function DownloadLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={jsonLd} />
      {children}
    </>
  );
}
