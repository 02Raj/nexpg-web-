import { LegalDoc } from '@/components/marketing/LegalDoc';
import { TERMS_SECTIONS } from '@/content/legal';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Terms of Service',
  description:
    'Terms for using RunMyPG’s PG owner console and Android app in India. Free in beta. Not a payment gateway, room-listing site or tenant portal.',
  path: '/terms',
});

export default function TermsPage() {
  return <LegalDoc title="Terms of Service" kicker="Legal" path="/terms" sections={TERMS_SECTIONS} />;
}
