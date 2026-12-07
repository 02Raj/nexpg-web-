import { JsonLd } from '@/components/JsonLd';
import { breadcrumbJsonLd, jsonLdGraph, pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Create a free PG owner account',
  description:
    'Sign up for RunMyPG — free PG management software for owners in India. Track beds, rent, tenants and security deposits from web and Android.',
  path: '/signup',
});

const jsonLd = jsonLdGraph(breadcrumbJsonLd([{ name: 'Sign up', path: '/signup' }]));

export default function SignupLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={jsonLd} />
      {children}
    </>
  );
}
