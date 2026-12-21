import 'server-only';

import { todayIST, websiteHost } from '@/lib/lead-contacts';
import type { Database, MonidLead, MonidSearchJob, MonidSettings, MonidSiteStatus } from '@nexpg/shared';
import type { SupabaseClient } from '@supabase/supabase-js';
import { estimateFromPrice, friendlyRunError, getRun, MonidError, priceOf, runTool, walletBalance, type MonidToolKey, type RunResult } from './client';
import {
  buildQueryPlan,
  classifyTier,
  extractEvidence,
  inCity,
  isAggregatorHost,
  isParkedPage,
  isRelevantBusiness,
  mergeEvidence,
  normalisePlace,
  pickContactPages,
  sameListing,
  siteStatusFor,
  toE164,
  type Candidate,
  type FetchedPage,
  type MonidFilters,
  type PageEvidence,
} from './extract';

type Db = SupabaseClient<Database>;

/** Defaults approved for the Lead Finder; settings can lower them but never exceed the ceilings. */
export const MONID_DEFAULTS = { per_search_cap_usd: 0.01, daily_cap_usd: 0.1, max_calls_per_search: 40 } as const;
export const MONID_CEILINGS = { per_search_cap_usd: 0.05, daily_cap_usd: 0.5, max_calls_per_search: 40 } as const;

const FETCH_BATCH = 10;
const STEP_LOCK_MS = 70_000;

type HostPage = { status: MonidSiteStatus } & PageEvidence;
type Cursor = {
  plan: { query: string; location: string }[];
  qi: number;
  candidates: Candidate[];
  homeQueue: string[]; // hosts
  contactQueue: { host: string; url: string }[];
  pages: Record<string, HostPage>;
  pending?: { runId: string; tool: MonidToolKey; kind: 'discover' | 'home' | 'contact'; callId: string; est: number; hosts?: string[] };
};

export async function loadSettings(db: Db): Promise<Pick<MonidSettings, 'per_search_cap_usd' | 'daily_cap_usd' | 'max_calls_per_search'>> {
  const { data } = await db.from('monid_settings').select('*').eq('id', true).maybeSingle();
  const pick = <K extends keyof typeof MONID_DEFAULTS>(k: K) =>
    Math.min(Number(data?.[k] ?? MONID_DEFAULTS[k]), MONID_CEILINGS[k]);
  return { per_search_cap_usd: pick('per_search_cap_usd'), daily_cap_usd: pick('daily_cap_usd'), max_calls_per_search: pick('max_calls_per_search') };
}

/** Spend recorded today (India time), including estimates reserved for calls still running. */
export async function spentToday(db: Db): Promise<number> {
  const startIST = new Date(`${todayIST()}T00:00:00+05:30`).toISOString();
  const { data } = await db.from('monid_api_calls').select('cost_usd, estimated_cost_usd, run_status').gte('created_at', startIST);
  return (data ?? []).reduce((s, c) => s + Number(c.run_status === 'RESERVED' ? c.estimated_cost_usd : c.cost_usd), 0);
}

export function newCursor(filters: MonidFilters): Cursor {
  return { plan: buildQueryPlan(filters), qi: 0, candidates: [], homeQueue: [], contactQueue: [], pages: {} };
}

/** Takes the per-job step lock so two tabs cannot run the same job at once. Returns the job, or null if busy. */
export async function lockJob(db: Db, id: string): Promise<MonidSearchJob | null> {
  const now = new Date();
  const { data } = await db
    .from('monid_search_jobs')
    .update({ step_lock_until: new Date(now.getTime() + STEP_LOCK_MS).toISOString() })
    .eq('id', id)
    .eq('status', 'running')
    .or(`step_lock_until.is.null,step_lock_until.lt.${now.toISOString()}`)
    .select('*')
    .maybeSingle();
  return (data as MonidSearchJob | null) ?? null;
}

type Budget = { cap: number; daily: number; maxCalls: number };

class Stop extends Error {
  constructor(
    readonly status: 'limit_reached' | 'failed',
    message: string,
  ) {
    super(message);
  }
}

/** Checks every limit, reserves the estimate, then runs. Records the call with its actual cost. */
async function guardedRun(
  db: Db,
  job: MonidSearchJob,
  budget: Budget,
  tool: MonidToolKey,
  input: Record<string, unknown>,
  maxResults: number,
): Promise<{ result: RunResult; callId: string; est: number }> {
  const est = estimateFromPrice(await priceOf(tool), maxResults);
  if (est == null) throw new Stop('failed', 'Unknown Monid price for this tool; nothing was run.');
  if (job.calls_used + 1 > budget.maxCalls) throw new Stop('limit_reached', `Stopped: ${budget.maxCalls} calls per search reached.`);
  if (Number(job.actual_cost_usd) + est > budget.cap + 1e-9) throw new Stop('limit_reached', `Stopped: the next call would pass the $${budget.cap} per-search limit.`);
  if ((await spentToday(db)) + est > budget.daily + 1e-9) throw new Stop('limit_reached', `Stopped: the $${budget.daily} daily limit would be passed.`);
  if (est > 0) {
    const w = await walletBalance();
    if (w.balanceUsd - w.heldUsd < est) throw new Stop('limit_reached', 'Stopped: the Monid balance is too low. Wallet recharge is disabled in RunMyPG.');
  }

  const { data: call, error } = await db
    .from('monid_api_calls')
    .insert({ job_id: job.id, provider: tool, endpoint: tool, estimated_cost_usd: est, cost_usd: 0, run_status: 'RESERVED' })
    .select('id')
    .single();
  if (error || !call) throw new Stop('failed', 'Could not record the API call; nothing was run.');
  job.calls_used += 1;
  job.actual_cost_usd = Number(job.actual_cost_usd) + est;

  const started = Date.now();
  let result: RunResult;
  try {
    result = await runTool(tool, input, { timeoutMs: 45_000, waitMs: 20_000 });
  } catch (err) {
    // Network/timeout: Monid may still have run it. Keep the estimate reserved so limits stay safe.
    await db.from('monid_api_calls').update({ run_status: 'UNKNOWN', cost_usd: est, error_code: err instanceof MonidError ? err.code : 'ERROR', duration_ms: Date.now() - started }).eq('id', call.id);
    throw new Stop('failed', err instanceof Error ? err.message : 'Monid call failed.');
  }
  await settleCall(db, job, call.id, est, result, Date.now() - started);
  return { result, callId: call.id, est };
}

async function settleCall(db: Db, job: MonidSearchJob, callId: string, est: number, r: RunResult, ms?: number) {
  const running = r.status === 'RUNNING' || r.status === 'READY';
  const cost = running ? est : r.costUsd;
  if (!running) job.actual_cost_usd = Number(job.actual_cost_usd) - est + cost;
  await db
    .from('monid_api_calls')
    .update({
      run_id: r.runId,
      http_status: r.httpStatus,
      run_status: running ? 'RESERVED' : r.status,
      provider_http_status: r.providerHttpStatus,
      cost_usd: running ? 0 : cost,
      result_count: r.resultCount,
      duration_ms: ms ?? null,
      error_code: r.errorCode,
    })
    .eq('id', callId);
}

function bump(p: Record<string, number>, k: string, n = 1) {
  p[k] = (p[k] ?? 0) + n;
}

function addPlaces(job: MonidSearchJob, cur: Cursor, filters: MonidFilters, output: Record<string, unknown> | null) {
  const p = job.progress;
  const rows = Array.isArray(output?.rows) ? (output!.rows as Record<string, unknown>[]) : [];
  bump(p, 'listings_seen', rows.length);
  for (const row of rows) {
    if (cur.candidates.length >= job.result_limit) break;
    const c = normalisePlace(row);
    if (!c) continue;
    if (!isRelevantBusiness(c.name, c.category) || !inCity(c.address, filters.city)) {
      bump(p, 'irrelevant');
      continue;
    }
    if (cur.candidates.some((x) => sameListing(x, c))) {
      bump(p, 'duplicates');
      continue;
    }
    cur.candidates.push(c);
  }
  p.discovered = cur.candidates.length;
}

function readPages(cur: Cursor, output: Record<string, unknown> | null, kind: 'home' | 'contact', asked: string[], job: MonidSearchJob) {
  const results = Array.isArray(output?.results) ? (output!.results as Record<string, unknown>[]) : [];
  const seen = new Set<string>();
  for (const r of results) {
    const page: FetchedPage = {
      url: String(r.url ?? ''),
      finalUrl: typeof r.final_url === 'string' ? r.final_url : undefined,
      text: typeof r.text === 'string' ? r.text : '',
      links: Array.isArray(r.links) ? (r.links as unknown[]).filter((l): l is string => typeof l === 'string') : [],
    };
    const host = websiteHost(page.url);
    if (!host) continue;
    seen.add(host);
    if (kind === 'home') {
      if (isParkedPage(page)) {
        cur.pages[host] = { status: 'parked', emails: [], whatsapp: [], emailUrl: null, whatsappUrl: null };
        bump(job.progress, 'parked');
        continue;
      }
      cur.pages[host] = { status: 'read', ...extractEvidence(page) };
      bump(job.progress, 'sites_read');
      for (const url of pickContactPages(page)) cur.contactQueue.push({ host, url });
    } else if (cur.pages[host]) {
      const merged = mergeEvidence([cur.pages[host], extractEvidence(page)]);
      cur.pages[host] = { ...cur.pages[host], ...merged };
      bump(job.progress, 'contact_pages_read');
    }
  }
  if (kind === 'home') {
    for (const host of asked) {
      if (!seen.has(host) && !cur.pages[host]) {
        cur.pages[host] = { status: 'fetch_failed', emails: [], whatsapp: [], emailUrl: null, whatsappUrl: null };
        bump(job.progress, 'sites_failed');
      }
    }
  }
}

function startEnrich(cur: Cursor) {
  const hosts = new Set<string>();
  for (const c of cur.candidates) if (c.host && !isAggregatorHost(c.host)) hosts.add(c.host);
  cur.homeQueue = [...hosts];
}

/** Read-only duplicate check against the existing scraper's table. */
async function existingGrowthLeads(db: Db, cands: Candidate[]): Promise<{ phones: Set<string>; cids: Set<string> }> {
  const phones = [...new Set(cands.map((c) => c.phoneKey).filter(Boolean))] as string[];
  const cids = [...new Set(cands.map((c) => c.cid).filter(Boolean))] as string[];
  const out = { phones: new Set<string>(), cids: new Set<string>() };
  if (!phones.length && !cids.length) return out;
  const ors = [phones.length ? `phone_key.in.(${phones.join(',')})` : '', cids.length ? `place_cid.in.(${cids.join(',')})` : ''].filter(Boolean).join(',');
  const { data } = await db.from('growth_leads').select('phone_key, place_cid').or(ors);
  for (const r of data ?? []) {
    if (r.phone_key) out.phones.add(r.phone_key);
    if (r.place_cid) out.cids.add(r.place_cid);
  }
  return out;
}

async function finalize(db: Db, job: MonidSearchJob, cur: Cursor, filters: MonidFilters) {
  const p = job.progress;
  const growth = await existingGrowthLeads(db, cur.candidates);
  const placeIds = cur.candidates.map((c) => c.placeId).filter(Boolean) as string[];
  const cids = cur.candidates.map((c) => c.cid).filter(Boolean) as string[];
  const known = new Set<string>();
  if (placeIds.length) {
    const { data } = await db.from('monid_leads').select('place_id').in('place_id', placeIds);
    for (const r of data ?? []) if (r.place_id) known.add(`p:${r.place_id}`);
  }
  if (cids.length) {
    const { data } = await db.from('monid_leads').select('cid').in('cid', cids);
    for (const r of data ?? []) if (r.cid) known.add(`c:${r.cid}`);
  }
  for (const c of cur.candidates) {
    if ((c.placeId && known.has(`p:${c.placeId}`)) || (c.cid && known.has(`c:${c.cid}`))) {
      bump(p, 'already_saved');
      continue;
    }
    const page = c.host ? cur.pages[c.host] : undefined;
    const ev: PageEvidence = page ?? { emails: [], whatsapp: [], emailUrl: null, whatsappUrl: null };
    const mobile = c.phoneKey && /^[6-9]\d{9}$/.test(c.phoneKey) ? c.phoneKey : null;
    const tier = classifyTier({ emails: ev.emails, whatsapp: ev.whatsapp, mobile });
    const wa = ev.whatsapp.includes(mobile ?? '') ? mobile : ev.whatsapp[0] ?? null;
    const row: Partial<MonidLead> = {
      job_id: job.id,
      business_name: c.name,
      category: c.category,
      state: filters.state,
      city: filters.city,
      locality: filters.locality ?? null,
      address: c.address,
      phone_key: c.phoneKey,
      phone_e164: c.phoneKey ? (mobile ? toE164(mobile) : c.phoneKey) : null,
      email: ev.emails[0] ?? null,
      emails: ev.emails,
      email_source_url: ev.emailUrl,
      whatsapp_status: wa ? 'published_on_website' : 'not_found',
      whatsapp_number: wa ? toE164(wa) : null,
      whatsapp_source_url: wa ? ev.whatsappUrl : null,
      whatsapp_matches_listing: wa ? wa === mobile : null,
      website: c.website,
      site_status: siteStatusFor(c, cur.pages),
      maps_url: c.mapsUrl,
      place_id: c.placeId,
      cid: c.cid,
      rating: c.rating,
      review_count: c.reviews,
      tier,
      in_growth_leads: Boolean((c.phoneKey && growth.phones.has(c.phoneKey)) || (c.cid && growth.cids.has(c.cid))),
    };
    const { error } = await db.from('monid_leads').insert(row);
    if (error) {
      bump(p, error.code === '23505' ? 'already_saved' : 'save_failed');
      continue;
    }
    bump(p, tier);
    if (row.in_growth_leads) bump(p, 'in_growth_leads');
  }
}

async function persist(db: Db, job: MonidSearchJob, cur: Cursor, extra: Partial<MonidSearchJob> = {}) {
  await db
    .from('monid_search_jobs')
    .update({
      cursor: cur as unknown as Record<string, unknown>,
      progress: job.progress,
      phase: job.phase,
      calls_used: job.calls_used,
      actual_cost_usd: Number(job.actual_cost_usd.toFixed(6)),
      updated_at: new Date().toISOString(),
      step_lock_until: null,
      ...extra,
    })
    .eq('id', job.id)
    .eq('status', 'running'); // never overwrite a search that was cancelled meanwhile
}

/** Runs one bounded unit of work (at most one Monid call) and saves progress. */
export async function runStep(db: Db, job: MonidSearchJob): Promise<MonidSearchJob> {
  const filters = job.filters as unknown as MonidFilters;
  const cur = job.cursor as unknown as Cursor;
  job.progress = { ...(job.progress ?? {}) };
  job.actual_cost_usd = Number(job.actual_cost_usd);
  const budget: Budget = { cap: Number(job.cap_usd), daily: (await loadSettings(db)).daily_cap_usd, maxCalls: job.max_calls };

  try {
    // A run left RUNNING by an earlier step: poll it instead of starting a new one.
    if (cur.pending) {
      const r = await getRun(cur.pending.runId);
      if (r.status === 'RUNNING' || r.status === 'READY') {
        await persist(db, job, cur);
        return { ...job, cursor: cur as unknown as Record<string, unknown> };
      }
      const pend = cur.pending;
      delete cur.pending;
      await settleCall(db, job, pend.callId, pend.est, r);
      handleResult(job, cur, filters, pend.kind, r, pend.hosts ?? []);
    } else if (job.phase === 'discover') {
      if (cur.qi < cur.plan.length && cur.candidates.length < job.result_limit) {
        const q = cur.plan[cur.qi];
        const limit = Math.min(100, Math.max(20, job.result_limit * 2));
        const { result, callId, est } = await guardedRun(db, job, budget, 'discover', { body: { query: q.query, location: q.location, limit, timeout: 40 } }, 1);
        cur.qi += 1;
        bump(job.progress, 'queries_done');
        if (waitLater(cur, result, 'discover', 'discover', callId, est)) return save();
        handleResult(job, cur, filters, 'discover', result, []);
      }
      if (cur.qi >= cur.plan.length || cur.candidates.length >= job.result_limit) {
        startEnrich(cur);
        job.phase = 'enrich_home';
      }
    } else if (job.phase === 'enrich_home') {
      const hosts = cur.homeQueue.splice(0, FETCH_BATCH);
      if (hosts.length) {
        const urls = hosts.map((h) => cur.candidates.find((c) => c.host === h)?.website ?? `https://${h}/`);
        const { result, callId, est } = await guardedRun(db, job, budget, 'fetch', { body: { urls, links: true, format: 'markdown', per_url_timeout_ms: 20_000 } }, urls.length);
        if (waitLater(cur, result, 'fetch', 'home', callId, est, hosts)) return save();
        handleResult(job, cur, filters, 'home', result, hosts);
      }
      if (!cur.homeQueue.length) job.phase = 'enrich_contact';
    } else if (job.phase === 'enrich_contact') {
      const batch = cur.contactQueue.splice(0, FETCH_BATCH);
      if (batch.length) {
        const { result, callId, est } = await guardedRun(db, job, budget, 'fetch', { body: { urls: batch.map((b) => b.url), links: true, format: 'markdown', per_url_timeout_ms: 20_000 } }, batch.length);
        if (waitLater(cur, result, 'fetch', 'contact', callId, est)) return save();
        handleResult(job, cur, filters, 'contact', result, []);
      }
      if (!cur.contactQueue.length) job.phase = 'finalize';
    } else if (job.phase === 'finalize') {
      await finalize(db, job, cur, filters);
      job.phase = 'done';
      const slim: Cursor = { ...cur, candidates: [], pages: {} };
      await persist(db, job, slim, { status: 'completed', finished_at: new Date().toISOString() });
      return { ...job, status: 'completed', cursor: slim as unknown as Record<string, unknown> };
    }
    return save();
  } catch (err) {
    if (err instanceof Stop) {
      // Keep what we already found: classify and save it before stopping.
      if (err.status === 'limit_reached' && job.phase !== 'done') {
        await finalize(db, job, cur, filters);
        job.phase = 'done';
      }
      await persist(db, job, { ...cur, candidates: [], pages: {} }, { status: err.status, error: err.message, finished_at: new Date().toISOString() });
      return { ...job, status: err.status, error: err.message };
    }
    const message = err instanceof MonidError ? err.message : 'The step failed unexpectedly.';
    await persist(db, job, cur, { status: 'failed', error: message, finished_at: new Date().toISOString() });
    return { ...job, status: 'failed', error: message };
  }

  async function save() {
    await persist(db, job, cur);
    return { ...job, cursor: cur as unknown as Record<string, unknown> };
  }
}

/** Cancels a running job. Places already found are saved; no further Monid calls are made. */
export async function cancelJob(db: Db, job: MonidSearchJob): Promise<void> {
  const filters = job.filters as unknown as MonidFilters;
  const cur = (job.cursor ?? {}) as unknown as Cursor;
  job.progress = { ...(job.progress ?? {}) };
  job.actual_cost_usd = Number(job.actual_cost_usd);
  if (cur.candidates?.length) await finalize(db, job, cur, filters);
  job.phase = 'done';
  await persist(db, job, { ...newCursor(filters), qi: cur.qi ?? 0 }, { status: 'cancelled', finished_at: new Date().toISOString() });
}

function waitLater(cur: Cursor, r: RunResult, tool: MonidToolKey, kind: 'discover' | 'home' | 'contact', callId: string, est: number, hosts?: string[]): boolean {
  if (r.runId && (r.status === 'RUNNING' || r.status === 'READY')) {
    cur.pending = { runId: r.runId, tool, kind, callId, est, hosts };
    return true;
  }
  return false;
}

function handleResult(job: MonidSearchJob, cur: Cursor, filters: MonidFilters, kind: 'discover' | 'home' | 'contact', r: RunResult, hosts: string[]) {
  if (r.status === 'REJECTED') throw new Stop('failed', friendlyRunError(r.errorCode));
  if (r.status !== 'COMPLETED' || (r.providerHttpStatus && r.providerHttpStatus >= 400)) {
    bump(job.progress, 'tool_errors');
    if (kind === 'home') for (const h of hosts) cur.pages[h] ??= { status: 'fetch_failed', emails: [], whatsapp: [], emailUrl: null, whatsappUrl: null };
    return;
  }
  if (kind === 'discover') addPlaces(job, cur, filters, r.output);
  else readPages(cur, r.output, kind, hosts, job);
}
