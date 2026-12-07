import { FreeToolLayout, freeToolMetadata } from '@/components/marketing/FreeToolLayout';
import { getFreeTool } from '@/content/free-tools';
import { ProfitCalculatorClient } from './ProfitCalculatorClient';

const TOOL = getFreeTool('pg-profit-calculator');

export const metadata = freeToolMetadata(TOOL);

export default function PgProfitCalculatorPage() {
  return (
    <FreeToolLayout tool={TOOL}>
      <ProfitCalculatorClient />
    </FreeToolLayout>
  );
}
