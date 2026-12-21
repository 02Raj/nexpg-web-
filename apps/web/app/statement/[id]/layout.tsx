import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Account statement',
  description: 'RunMyPG tenant account statement.',
  path: '/statement',
  index: false,
});

export default function StatementLayout({ children }: { children: React.ReactNode }) {
  return children;
}
