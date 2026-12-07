import { FreeToolLayout, freeToolMetadata } from '@/components/marketing/FreeToolLayout';
import { getFreeTool } from '@/content/free-tools';
import { AdmissionFormClient } from './AdmissionFormClient';

const TOOL = getFreeTool('pg-admission-form-generator');

export const metadata = freeToolMetadata(TOOL);

export default function PgAdmissionFormPage() {
  return (
    <FreeToolLayout tool={TOOL}>
      <AdmissionFormClient />
    </FreeToolLayout>
  );
}
