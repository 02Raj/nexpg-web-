import type { GrowthLead } from '@nexpg/shared';

export type { GrowthLead };

async function errorFrom(res: Response, fallback: string): Promise<Error> {
  const json = (await res.json().catch(() => ({}))) as { error?: string };
  return new Error(json.error || fallback);
}

export async function fetchGrowthLeads(filters?: {
  city?: string;
  status?: string;
}): Promise<GrowthLead[]> {
  const params = new URLSearchParams();
  if (filters?.city && filters.city !== 'all') params.set('city', filters.city);
  if (filters?.status && filters.status !== 'all') params.set('status', filters.status);

  const res = await fetch(`/api/platform/leads?${params.toString()}`, {
    credentials: 'include',
  });
  if (!res.ok) throw new Error('Could not fetch leads');
  const json = (await res.json()) as { leads?: GrowthLead[] };
  return json.leads ?? [];
}

export async function addGrowthLead(
  lead: {
    name: string;
    owner_name?: string;
    phone?: string;
    email?: string;
    city: string;
    area?: string;
    notes?: string;
  },
  generateAiPitch = true
): Promise<GrowthLead> {
  const res = await fetch('/api/platform/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ leads: [lead], generateAiPitch }),
  });
  if (!res.ok) throw await errorFrom(res, 'Could not add lead');
  const json = (await res.json()) as { leads?: GrowthLead[] };
  if (!json.leads?.[0]) throw new Error('No lead returned');
  return json.leads[0];
}

export async function updateGrowthLead(
  id: string,
  updates: Partial<GrowthLead>
): Promise<GrowthLead> {
  const res = await fetch('/api/platform/leads', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ id, ...updates }),
  });
  if (!res.ok) throw await errorFrom(res, 'Could not update lead');
  const json = (await res.json()) as { lead?: GrowthLead };
  if (!json.lead) throw new Error('No lead returned');
  return json.lead;
}

export async function regenerateLeadPitch(leadId: string): Promise<string> {
  const res = await fetch('/api/platform/leads/generate-pitch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ leadId, type: 'whatsapp' }),
  });
  if (!res.ok) throw new Error('Could not generate pitch');
  const json = (await res.json()) as { pitch?: string; error?: string };
  if (!json.pitch) throw new Error(json.error || 'Empty pitch returned');
  return json.pitch;
}

export async function regenerateLeadEmail(leadId: string): Promise<string> {
  const res = await fetch('/api/platform/leads/generate-pitch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ leadId, type: 'email' }),
  });
  if (!res.ok) throw new Error('Could not generate email pitch');
  const json = (await res.json()) as { email_body?: string; error?: string };
  if (!json.email_body) throw new Error(json.error || 'Empty email returned');
  return json.email_body;
}

export async function sendLeadEmail(params: {
  leadId: string;
  to: string;
  subject: string;
  headline: string;
  body: string;
}): Promise<{ id: string; lead: GrowthLead | null }> {
  const res = await fetch('/api/platform/leads/send-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const json = (await res.json().catch(() => ({}))) as {
    id?: string;
    lead?: GrowthLead | null;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(json.error || 'Could not send email');
  }
  return { id: json.id ?? '', lead: json.lead ?? null };
}

export type ScrapeResult = {
  message: string;
  count: number;
  inserted: number;
  duplicates: number;
  noContact: number;
  withEmail: number;
  withPhone: number;
  listingsSeen: number;
  searchesUsed: number;
  exhausted: boolean;
  progress: { step: number; total: number };
  leads: GrowthLead[];
};

export async function scrapeHubLeads(
  city: string,
  options: { generatePitches?: boolean; findEmails?: boolean; restart?: boolean } = {}
): Promise<ScrapeResult> {
  const res = await fetch('/api/platform/leads/scrape', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      city,
      generatePitches: options.generatePitches ?? true,
      findEmails: options.findEmails ?? true,
      restart: options.restart ?? false,
    }),
  });
  if (!res.ok) throw await errorFrom(res, 'Could not fetch leads');
  return (await res.json()) as ScrapeResult;
}

export type FindEmailResult = {
  found: boolean;
  email: string | null;
  source: GrowthLead['email_source'];
  evidenceUrl: string | null;
  candidates: string[];
  lead: GrowthLead;
};

export async function findLeadEmail(leadId: string): Promise<FindEmailResult> {
  const res = await fetch('/api/platform/leads/find-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ leadId }),
  });
  if (!res.ok) throw await errorFrom(res, 'Could not search for an email');
  return (await res.json()) as FindEmailResult;
}
