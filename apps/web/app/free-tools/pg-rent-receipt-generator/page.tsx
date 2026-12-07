import { FreeToolLayout, freeToolMetadata } from '@/components/marketing/FreeToolLayout';
import { getFreeTool } from '@/content/free-tools';
import { RentReceiptClient } from './RentReceiptClient';

const TOOL = getFreeTool('pg-rent-receipt-generator');

export const metadata = freeToolMetadata(TOOL);

export default function PgRentReceiptGeneratorPage() {
  return (
    <FreeToolLayout tool={TOOL}>
      <RentReceiptClient />
    </FreeToolLayout>
  );
}
