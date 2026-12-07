import { FreeToolLayout, freeToolMetadata } from '@/components/marketing/FreeToolLayout';
import { getFreeTool } from '@/content/free-tools';
import { ElectricityCalculatorClient } from './ElectricityCalculatorClient';

const TOOL = getFreeTool('pg-electricity-bill-calculator');

export const metadata = freeToolMetadata(TOOL);

export default function PgElectricityCalculatorPage() {
  return (
    <FreeToolLayout tool={TOOL}>
      <ElectricityCalculatorClient />
    </FreeToolLayout>
  );
}
