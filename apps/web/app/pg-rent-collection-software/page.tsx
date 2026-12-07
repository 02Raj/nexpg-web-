import { SolutionLanding } from '@/components/marketing/SolutionLanding';
import { getSolution } from '@/content/solutions';
import { pageMetadata } from '@/lib/seo';

const PAGE = getSolution('pg-rent-collection-software')!;

export const metadata = pageMetadata({
  title: PAGE.title,
  description: PAGE.description,
  path: PAGE.path,
  keywords: [
    'pg rent collection app india',
    'pg rent collection software',
    'pg rent collection software free india',
    'pg rent reminder app',
    'pg billing software',
    'pg rent tracker',
    'paying guest rent software',
  ],
});

export default function PgRentCollectionSoftwarePage() {
  return <SolutionLanding page={PAGE} />;
}
