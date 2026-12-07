import { FreeToolLayout, freeToolMetadata } from '@/components/marketing/FreeToolLayout';
import { getFreeTool } from '@/content/free-tools';
import { DepositSettlementClient } from './DepositSettlementClient';

const TOOL = getFreeTool('pg-deposit-settlement-calculator');

export const metadata = freeToolMetadata(TOOL);

export default function PgDepositSettlementPage() {
  return (
    <FreeToolLayout tool={TOOL}>
      <DepositSettlementClient />
    </FreeToolLayout>
  );
}
