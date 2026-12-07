import { LegalDoc } from '@/components/marketing/LegalDoc';
import { COOKIE_SECTIONS } from '@/content/legal';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Cookie Policy',
  description:
    'How RunMyPG uses cookies and local storage: a necessary session cookie for login, and optional analytics that stay off unless you allow them.',
  path: '/cookies',
});

export default function CookiesPage() {
  return <LegalDoc title="Cookie Policy" kicker="Legal" path="/cookies" sections={COOKIE_SECTIONS} />;
}
