import type { MonidLead, MonidLeadStatus, MonidLeadTier, MonidSearchJob } from '@nexpg/shared';

export type { MonidLead, MonidLeadStatus, MonidLeadTier };

export type MonidJobSummary = Omit<MonidSearchJob, 'cursor' | 'step_lock_until' | 'created_by'>;
export type MonidStepJob = Pick<
  MonidSearchJob,
  'id' | 'status' | 'phase' | 'progress' | 'calls_used' | 'actual_cost_usd' | 'cap_usd' | 'max_calls' | 'error'
>;
export type MonidLimits = { per_search_cap_usd: number; daily_cap_usd: number; max_calls_per_search: number };
export type MonidUsage = {
  totalCostUsd: number;
  todayCostUsd: number;
  calls: number;
  byProvider: Record<string, { calls: number; costUsd: number }>;
  tiers: Record<MonidLeadTier, number>;
  qualifiedLeads: number;
  costPerQualifiedUsd: number | null;
  wallet: { balanceUsd: number; heldUsd: number } | null;
  walletError: string | null;
  settings: MonidLimits;
  autoReload: false;
  paidEnrichment: { hunter: boolean; anymailfinder: boolean; tilionSessions: boolean };
};

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: init?.body ? { 'Content-Type': 'application/json', ...init.headers } : init?.headers,
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json;
}

export const fetchMonidJobs = () => call<{ jobs: MonidJobSummary[]; configured: boolean }>('/api/platform/monid/jobs');

export const startMonidJob = (input: {
  state: string;
  city: string;
  locality?: string;
  categories: string[];
  keyword?: string;
  limit: number;
}) => call<{ job: MonidJobSummary }>('/api/platform/monid/jobs', { method: 'POST', body: JSON.stringify(input) });

export const stepMonidJob = (id: string) =>
  call<{ job?: MonidStepJob; busy?: boolean; status?: string }>(`/api/platform/monid/jobs/${id}/step`, { method: 'POST' });

export const cancelMonidJob = (id: string) => call<{ ok: true }>(`/api/platform/monid/jobs/${id}/cancel`, { method: 'POST' });

export function fetchMonidLeads(filters: { tier?: string; status?: string; city?: string; job?: string } = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) if (v && v !== 'all') p.set(k, v);
  return call<{ leads: MonidLead[] }>(`/api/platform/monid/leads?${p}`).then((r) => r.leads);
}

export const updateMonidLead = (
  id: string,
  patch: {
    status?: MonidLeadStatus;
    notes?: string | null;
    follow_up_on?: string | null;
    contacted?: boolean;
    whatsapp_confirmed?: boolean;
  },
) => call<{ lead: MonidLead }>('/api/platform/monid/leads', { method: 'PATCH', body: JSON.stringify({ id, ...patch }) }).then((r) => r.lead);

export const deleteMonidLead = (id: string) =>
  call<{ ok: true }>(`/api/platform/monid/leads?id=${encodeURIComponent(id)}`, { method: 'DELETE' });

export const fetchMonidUsage = () => call<MonidUsage>('/api/platform/monid/usage');

export const saveMonidLimits = (s: MonidLimits) =>
  call<{ settings: MonidLimits }>('/api/platform/monid/settings', { method: 'PUT', body: JSON.stringify(s) });

export function monidExportUrl(opts: { tier?: string; job?: string; format: 'csv' | 'xlsx' }) {
  const p = new URLSearchParams({ format: opts.format });
  if (opts.tier && opts.tier !== 'all') p.set('tier', opts.tier);
  if (opts.job) p.set('job', opts.job);
  return `/api/platform/monid/export?${p}`;
}
