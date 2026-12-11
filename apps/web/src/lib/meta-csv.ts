import type { PlatformMetaLead } from '@nexpg/shared/database';

export type MetaLeadInput = Omit<PlatformMetaLead, 'id' | 'created_at' | 'created_by'>;

export function normalizeEmail(value: string | null | undefined) {
  return (value ?? '').trim().toLowerCase();
}

export function normalizePhone(value: string | null | undefined) {
  const digits = (value ?? '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : '';
}

// Handles quoted commas, escaped quotes and newlines in Meta Leads Center exports.
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '"') {
      if (quoted && input[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === ',' && !quoted) {
      row.push(field.trim()); field = '';
    } else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      row.push(field.trim()); field = '';
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function stableId(value: string) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16);
}

export function parseMetaCsv(text: string): { leads: MetaLeadInput[]; skipped: number } {
  const rows = parseCsvRows(text);
  if (rows.length < 2) return { leads: [], skipped: 0 };
  const headers = rows[0].map((h) => h.toLowerCase().replace(/[\s-]+/g, '_'));
  const column = (...names: string[]) => headers.findIndex((h) => names.includes(h));
  const name = column('full_name', 'name');
  const email = column('email', 'email_address');
  const phone = column('phone_number', 'phone', 'mobile', 'mobile_number');
  const campaign = column('campaign_name', 'campaign', 'ad_name');
  const submitted = column('created_time', 'created_at', 'date', 'submission_time');
  const leadId = column('id', 'lead_id', 'leadgen_id');
  if (email < 0 && phone < 0) return { leads: [], skipped: rows.length - 1 };
  const leads: MetaLeadInput[] = [];
  let skipped = 0;
  for (const row of rows.slice(1)) {
    const em = normalizeEmail(row[email]);
    const ph = normalizePhone(row[phone]);
    if (!em && !ph) { skipped++; continue; }
    const rawDate = submitted >= 0 ? row[submitted] : '';
    const parsedDate = Date.parse(rawDate);
    const external = leadId >= 0 ? row[leadId] : '';
    leads.push({
      external_id: external ? `meta:${external}` : `csv:${stableId(row.join('\u001f'))}`,
      source: 'csv',
      full_name: (name >= 0 ? row[name] : '') || 'Meta lead',
      email: em,
      phone: ph,
      campaign: (campaign >= 0 ? row[campaign] : '') || 'Unknown campaign',
      submitted_at: Number.isFinite(parsedDate) ? new Date(parsedDate).toISOString() : new Date().toISOString(),
    });
  }
  return { leads, skipped };
}
