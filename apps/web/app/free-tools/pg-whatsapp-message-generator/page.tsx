import { FreeToolLayout, freeToolMetadata } from '@/components/marketing/FreeToolLayout';
import { getFreeTool } from '@/content/free-tools';
import { WhatsappMessageClient } from './WhatsappMessageClient';

const TOOL = getFreeTool('pg-whatsapp-message-generator');

export const metadata = freeToolMetadata(TOOL);

export default function PgWhatsappMessageGeneratorPage() {
  return (
    <FreeToolLayout tool={TOOL}>
      <WhatsappMessageClient />
    </FreeToolLayout>
  );
}
