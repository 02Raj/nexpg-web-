import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Rent receipt',
  description: 'RunMyPG rent receipt.',
  path: '/receipt',
  index: false,
});

export default function ReceiptLayout({ children }: { children: React.ReactNode }) {
  return children;
}
