/**
 * Monid Lead Finder: step engine, spend guards, auth and exports, against an in-memory Supabase
 * and a mocked Monid API. No network and no real key.
 */
jest.mock('server-only', () => ({}));

const mockGetUser = jest.fn();
let mockDb: FakeDb;
jest.mock('../../src/lib/supabase/server', () => ({
  createClient: async () => Object.assign(mockDb, { auth: { getUser: mockGetUser } }),
}));

import { GET as jobsGET, POST as jobsPOST } from '../../app/api/platform/monid/jobs/route';
import { POST as cancelPOST } from '../../app/api/platform/monid/jobs/[id]/cancel/route';
import { PATCH as leadsPATCH } from '../../app/api/platform/monid/leads/route';
import { PUT as settingsPUT } from '../../app/api/platform/monid/settings/route';
import { newCursor, runStep } from '../../src/lib/monid/jobs';
import { toXlsx } from '../../src/lib/monid/xlsx';
import type { MonidSearchJob } from '@nexpg/shared';

/* ───────── in-memory Supabase ───────── */

type Row = Record<string, unknown>;
type Filter = (r: Row) => boolean;

function parseOr(expr: string): Filter {
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (const ch of expr) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else cur += ch;
  }
  parts.push(cur);
  const tests = parts.map((p) => {
    const [col, op, ...rest] = p.split('.');
    const val = rest.join('.');
    if (op === 'is') return (r: Row) => r[col] == null;
    if (op === 'lt') return (r: Row) => String(r[col]) < val;
    if (op === 'in') {
      const set = val.replace(/^\(|\)$/g, '').split(',');
      return (r: Row) => set.includes(String(r[col]));
    }
    return (r: Row) => String(r[col]) === val;
  });
  return (r) => tests.some((t) => t(r));
}

const UNIQUE: Record<string, string[]> = { monid_leads: ['place_id', 'cid'] };

class Query {
  private filters: Filter[] = [];
  private op: 'select' | 'insert' | 'update' | 'delete' | 'upsert' = 'select';
  private payload: Row | Row[] | null = null;
  private wantRows = false;
  private one: 'single' | 'maybe' | null = null;
  private cols: string[] | null = null;
  constructor(
    private db: FakeDb,
    private table: string,
  ) {}
  select(cols?: string) {
    if (cols && cols !== '*') this.cols = cols.split(',').map((c) => c.trim());
    this.wantRows = true;
    return this;
  }
  insert(p: Row | Row[]) {
    this.op = 'insert';
    this.payload = p;
    return this;
  }
  update(p: Row) {
    this.op = 'update';
    this.payload = p;
    return this;
  }
  upsert(p: Row) {
    this.op = 'upsert';
    this.payload = p;
    return this;
  }
  delete() {
    this.op = 'delete';
    return this;
  }
  eq(c: string, v: unknown) {
    this.filters.push((r) => r[c] === v);
    return this;
  }
  gte(c: string, v: string) {
    this.filters.push((r) => String(r[c]) >= v);
    return this;
  }
  in(c: string, vs: unknown[]) {
    this.filters.push((r) => vs.includes(r[c]));
    return this;
  }
  ilike() {
    return this;
  }
  or(expr: string) {
    this.filters.push(parseOr(expr));
    return this;
  }
  order() {
    return this;
  }
  limit() {
    return this;
  }
  single() {
    this.one = 'single';
    return this.run();
  }
  maybeSingle() {
    this.one = 'maybe';
    return this.run();
  }
  then<T>(res: (v: { data: unknown; error: unknown }) => T, rej?: (e: unknown) => T) {
    return this.run().then(res, rej);
  }
  private async run(): Promise<{ data: unknown; error: { code: string } | null }> {
    const rows = (this.db.tables[this.table] ??= []);
    if (this.op !== 'select') this.db.writes.push(this.table);
    let out: Row[] = [];
    if (this.op === 'insert' || this.op === 'upsert') {
      for (const p of ([] as Row[]).concat(this.payload as Row)) {
        if (this.op === 'upsert') {
          const i = rows.findIndex((r) => r.id === p.id);
          if (i >= 0) {
            rows[i] = { ...rows[i], ...p };
            out.push(rows[i]);
            continue;
          }
        }
        for (const col of UNIQUE[this.table] ?? []) {
          if (p[col] != null && rows.some((r) => r[col] === p[col])) return { data: null, error: { code: '23505' } };
        }
        if (this.table === 'monid_search_jobs' && rows.some((r) => r.status === 'running')) return { data: null, error: { code: '23505' } };
        const row = { id: `00000000-0000-4000-8000-${String(++this.db.seq).padStart(12, '0')}`, created_at: new Date().toISOString(), ...this.db.defaults(this.table), ...p };
        rows.push(row);
        out.push(row);
      }
    } else {
      out = rows.filter((r) => this.filters.every((f) => f(r)));
      if (this.op === 'update') for (const r of out) Object.assign(r, this.payload);
      if (this.op === 'delete') this.db.tables[this.table] = rows.filter((r) => !out.includes(r));
    }
    if (this.cols) out = out.map((r) => Object.fromEntries(this.cols!.map((c) => [c, r[c]])));
    const data = this.one ? (out[0] ?? null) : this.wantRows || this.op === 'select' ? out : null;
    if (this.one === 'single' && !data) return { data: null, error: { code: 'PGRST116' } };
    return { data: data ? JSON.parse(JSON.stringify(data)) : data, error: null };
  }
}

class FakeDb {
  tables: Record<string, Row[]> = {};
  writes: string[] = [];
  seq = 0;
  from(t: string) {
    return new Query(this, t);
  }
  defaults(t: string): Row {
    if (t === 'monid_search_jobs') return { status: 'running', phase: 'discover', calls_used: 0, actual_cost_usd: 0, step_lock_until: null, error: null, progress: {} };
    if (t === 'monid_leads') return { status: 'new', notes: null, follow_up_on: null, last_contacted_at: null, emails: [] };
    return {};
  }
}

/* ───────── mocked Monid API ───────── */

const PLACES = [
  { name: 'Sunrise PG', category: 'Paying guest house', address: 'Sector 14, Gurugram, Haryana', phone: '+91 98765 43210', website: 'https://sunrisepg.in/', place_id: 'P1', cid: '111' },
  { name: 'Sunrise PG', category: 'Paying guest house', address: 'Sector 14, Gurugram, Haryana', phone: '+91 98765 43210', website: 'https://sunrisepg.in/', place_id: 'P1', cid: '111' },
  { name: 'PG Cabs', category: 'Taxi service', address: 'Sector 14, Gurugram', phone: '+91 99999 00000', place_id: 'P2' },
  { name: 'Green Girls Hostel', category: 'Hostel', address: 'Sector 15, Gurugram', phone: '+91 91234 56789', website: 'https://www.nobroker.in/x', place_id: 'P3' },
  { name: 'Parked Boys PG', category: 'Hostel', address: 'Sector 16, Gurugram', phone: '+91 90000 11111', website: 'https://parkedpg.in', place_id: 'P4' },
  { name: 'Noida PG', category: 'Hostel', address: 'Sector 62, Noida', phone: '+91 90000 22222', place_id: 'P5' },
];

let runBodies: Record<string, unknown>[] = [];
let runResponse: (body: Record<string, unknown>) => { status: number; json: Record<string, unknown> };

function defaultRun(body: Record<string, unknown>) {
  if (body.provider === 'crawl4ai') return { status: 200, json: { runId: 'r1', status: 'COMPLETED', cost: { value: 0.00013 }, output: { rows: PLACES }, providerResponse: { httpStatus: 200 } } };
  const urls = ((body.input as { body: { urls: string[] } }).body.urls) ?? [];
  const results = urls.map((url) => {
    if (url.includes('parkedpg')) return { url, text: 'This domain is for sale. Buy this domain today at a great price.', links: [] };
    if (url.includes('/contact')) return { url, text: 'Reach us. WhatsApp 98765 43210', links: ['mailto:owner@sunrisepg.in'] };
    return { url, text: 'Sunrise PG, furnished rooms with meals in Sector 14 Gurugram.', links: ['https://sunrisepg.in/contact', 'https://wa.me/919876543210'] };
  });
  return { status: 200, json: { runId: 'r2', status: 'COMPLETED', cost: { value: 0 }, output: { results, errors: [] }, providerResponse: { httpStatus: 200 } } };
}

const fetchMock = jest.fn(async (url: string, init?: { body?: string }) => {
  const body = init?.body ? JSON.parse(init.body) : {};
  let out: { status: number; json: Record<string, unknown> };
  if (url.endsWith('/v1/inspect')) {
    out = { status: 200, json: { price: body.provider === 'crawl4ai' ? { type: 'TIERED', default: { type: 'PER_CALL', amount: { value: 0.00013 } } } : { type: 'PER_CALL', amount: { value: 0 } } } };
  } else if (url.endsWith('/v1/wallet/balance')) {
    out = { status: 200, json: { balance: { value: 0.99 }, held: { value: 0 } } };
  } else if (url.endsWith('/v1/run')) {
    runBodies.push(body);
    out = runResponse(body);
  } else out = { status: 404, json: {} };
  return { status: out.status, json: async () => out.json } as unknown as Response;
});

/* ───────── helpers ───────── */

const FILTERS = { country: 'India', state: 'Haryana', city: 'Gurgaon', categories: ['pg'] };

function seedJob(over: Partial<MonidSearchJob> = {}): MonidSearchJob {
  const job = {
    id: '11111111-1111-4111-8111-111111111111',
    created_at: new Date().toISOString(),
    filters: FILTERS,
    result_limit: 25,
    status: 'running',
    phase: 'discover',
    progress: {},
    cursor: newCursor(FILTERS as never),
    cap_usd: 0.01,
    max_calls: 40,
    calls_used: 0,
    actual_cost_usd: 0,
    step_lock_until: null,
    error: null,
    ...over,
  } as unknown as MonidSearchJob;
  mockDb.tables.monid_search_jobs = [JSON.parse(JSON.stringify(job))];
  return job;
}

async function runToEnd(job: MonidSearchJob) {
  let j = job;
  for (let i = 0; i < 20 && j.status === 'running'; i++) {
    const fresh = mockDb.tables.monid_search_jobs.find((r) => r.id === j.id) as unknown as MonidSearchJob;
    j = await runStep(mockDb as never, JSON.parse(JSON.stringify(fresh)));
  }
  return mockDb.tables.monid_search_jobs.find((r) => r.id === job.id) as unknown as MonidSearchJob;
}

beforeEach(() => {
  mockDb = new FakeDb();
  mockDb.tables.growth_leads = [{ id: 'g1', phone_key: '9876543210', place_cid: null, name: 'Existing' }];
  mockDb.tables.monid_settings = [{ id: true, per_search_cap_usd: 0.01, daily_cap_usd: 0.1, max_calls_per_search: 40 }];
  runBodies = [];
  runResponse = defaultRun;
  fetchMock.mockClear();
  global.fetch = fetchMock as unknown as typeof fetch;
  process.env.MONID_API_KEY = 'test-key';
  process.env.NEXT_PUBLIC_PLATFORM_ADMIN_EMAILS = 'admin@example.com';
  delete process.env.MONID_ADMIN_EMAILS;
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1', email: 'admin@example.com' } } });
});

/* ───────── engine ───────── */

describe('runStep', () => {
  it('discovers, filters, dedupes, reads websites and saves tiered leads', async () => {
    const done = await runToEnd(seedJob());
    expect(done.status).toBe('completed');
    const leads = mockDb.tables.monid_leads;
    expect(leads.map((l) => l.business_name).sort()).toEqual(['Green Girls Hostel', 'Parked Boys PG', 'Sunrise PG']);

    const sunrise = leads.find((l) => l.business_name === 'Sunrise PG')!;
    expect(sunrise).toMatchObject({
      tier: 'premium',
      email: 'owner@sunrisepg.in',
      email_source_url: 'https://sunrisepg.in/contact',
      whatsapp_status: 'published_on_website',
      whatsapp_number: '+919876543210',
      whatsapp_matches_listing: true,
      in_growth_leads: true,
      site_status: 'read',
    });
    expect(leads.find((l) => l.business_name === 'Green Girls Hostel')).toMatchObject({ tier: 'basic', site_status: 'aggregator', email: null, whatsapp_status: 'not_found' });
    expect(leads.find((l) => l.business_name === 'Parked Boys PG')).toMatchObject({ tier: 'basic', site_status: 'parked' });

    expect(done.progress).toMatchObject({ irrelevant: 2, duplicates: 1, premium: 1, basic: 2, parked: 1 });
    expect(Number(done.actual_cost_usd)).toBeCloseTo(0.00013, 6);
    // The aggregator host is never fetched.
    expect(JSON.stringify(runBodies)).not.toContain('nobroker');
    expect(mockDb.tables.monid_api_calls.every((c) => c.run_status === 'COMPLETED')).toBe(true);
  });

  it('never writes to the existing scraper tables', async () => {
    await runToEnd(seedJob());
    expect(mockDb.writes.filter((t) => t.startsWith('growth_'))).toEqual([]);
    expect(mockDb.tables.growth_leads).toEqual([{ id: 'g1', phone_key: '9876543210', place_cid: null, name: 'Existing' }]);
  });

  it('skips places saved by an earlier search', async () => {
    mockDb.tables.monid_leads = [{ id: 'x', place_id: 'P1', business_name: 'Sunrise PG' }];
    const done = await runToEnd(seedJob());
    expect(done.progress.already_saved).toBe(1);
    expect(mockDb.tables.monid_leads.filter((l) => l.place_id === 'P1')).toHaveLength(1);
  });

  it('stops before a paid call that would pass the per-search cap', async () => {
    const done = await runToEnd(seedJob({ cap_usd: 0.0001 }));
    expect(done.status).toBe('limit_reached');
    expect(done.error).toMatch(/per-search limit/);
    expect(runBodies).toHaveLength(0);
  });

  it('stops when today would pass the daily cap', async () => {
    mockDb.tables.monid_api_calls = [{ id: 'old', created_at: new Date().toISOString(), cost_usd: 0.1, estimated_cost_usd: 0.1, run_status: 'COMPLETED', provider: 'discover' }];
    const done = await runToEnd(seedJob());
    expect(done.status).toBe('limit_reached');
    expect(done.error).toMatch(/daily limit/);
    expect(runBodies).toHaveLength(0);
  });

  it('stops at the call limit', async () => {
    const done = await runToEnd(seedJob({ calls_used: 40 }));
    expect(done.status).toBe('limit_reached');
    expect(runBodies).toHaveLength(0);
  });

  it('records a rejected run at zero cost and fails the search', async () => {
    runResponse = () => ({ status: 400, json: { errorCode: 'VALIDATION_FAILED' } });
    const done = await runToEnd(seedJob());
    expect(done.status).toBe('failed');
    expect(mockDb.tables.monid_api_calls[0]).toMatchObject({ run_status: 'REJECTED', cost_usd: 0 });
    expect(Number(done.actual_cost_usd)).toBe(0);
  });

  it('only calls the approved Monid tools', async () => {
    await runToEnd(seedJob());
    const tools = new Set(runBodies.map((b) => `${b.provider} ${b.endpoint}`));
    expect([...tools].sort()).toEqual(['crawl4ai /google/maps-places', 'tinyfish /free/fetch']);
    const urls = fetchMock.mock.calls.map((c) => c[0] as string);
    expect(urls.some((u) => /topup|recharge|auto/i.test(u))).toBe(false);
  });
});

/* ───────── routes ───────── */

describe('routes', () => {
  it('rejects signed-out users and non-admins', async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null } });
    expect((await jobsGET()).status).toBe(401);
    mockGetUser.mockResolvedValueOnce({ data: { user: { id: 'u2', email: 'owner@example.com' } } });
    expect((await jobsGET()).status).toBe(403);
  });

  it('honours the optional MONID_ADMIN_EMAILS allowlist', async () => {
    process.env.MONID_ADMIN_EMAILS = 'someone-else@example.com';
    expect((await jobsGET()).status).toBe(403);
  });

  it('starts one search at a time with the configured limits', async () => {
    const req = () => new Request('http://x/api', { method: 'POST', body: JSON.stringify({ state: 'Haryana', city: 'Gurgaon', limit: 10 }) });
    const first = await jobsPOST(req());
    expect(first.status).toBe(201);
    const body = await first.json();
    expect(body.job).toMatchObject({ cap_usd: 0.01, max_calls: 40, result_limit: 10 });
    expect(body.job.cursor).toBeUndefined();
    expect((await jobsPOST(req())).status).toBe(409);
  });

  it('refuses to start without a server key', async () => {
    delete process.env.MONID_API_KEY;
    const res = await jobsPOST(new Request('http://x/api', { method: 'POST', body: JSON.stringify({ state: 'Haryana', city: 'Gurgaon', limit: 10 }) }));
    expect(res.status).toBe(424);
  });

  it('caps settings at the hard ceilings', async () => {
    const put = (b: unknown) => settingsPUT(new Request('http://x/api', { method: 'PUT', body: JSON.stringify(b) }));
    expect((await put({ per_search_cap_usd: 1, daily_cap_usd: 0.1, max_calls_per_search: 40 })).status).toBe(400);
    expect((await put({ per_search_cap_usd: 0.01, daily_cap_usd: 0.1, max_calls_per_search: 41 })).status).toBe(400);
    expect((await put({ per_search_cap_usd: 0.02, daily_cap_usd: 0.2, max_calls_per_search: 30 })).status).toBe(200);
  });

  it('cancel saves found places and makes no Monid calls', async () => {
    const job = seedJob();
    await runStep(mockDb as never, JSON.parse(JSON.stringify(job))); // one discover step
    const before = runBodies.length;
    const res = await cancelPOST(new Request('http://x', { method: 'POST' }), { params: Promise.resolve({ id: job.id }) });
    expect(res.status).toBe(200);
    expect(runBodies.length).toBe(before);
    expect(mockDb.tables.monid_search_jobs[0].status).toBe('cancelled');
    expect(mockDb.tables.monid_leads.length).toBeGreaterThan(0);
  });

  it('WhatsApp confirmation is a separate, reversible admin action', async () => {
    mockDb.tables.monid_leads = [
      { id: '22222222-2222-4222-8222-222222222222', business_name: 'A', whatsapp_status: 'published_on_website', whatsapp_number: '+919876543210', whatsapp_source_url: 'https://a.in', phone_e164: '+919876543210', status: 'new' },
    ];
    const patch = (b: unknown) => leadsPATCH(new Request('http://x', { method: 'PATCH', body: JSON.stringify({ id: '22222222-2222-4222-8222-222222222222', ...(b as object) }) }));
    await patch({ contacted: true });
    expect(mockDb.tables.monid_leads[0].whatsapp_status).toBe('published_on_website');
    await patch({ whatsapp_confirmed: true });
    expect(mockDb.tables.monid_leads[0].whatsapp_status).toBe('confirmed_by_admin');
    await patch({ whatsapp_confirmed: false });
    expect(mockDb.tables.monid_leads[0].whatsapp_status).toBe('published_on_website');
    expect((await patch({ status: 'bogus' })).status).toBe(400);
  });
});

describe('toXlsx', () => {
  it('writes a zip with text-only cells', () => {
    const bytes = toXlsx([{ a: '=1+1', b: 'R&D <x>' }], ['a', 'b']);
    expect(Buffer.from(bytes.slice(0, 2)).toString('latin1')).toBe('PK');
    const s = Buffer.from(bytes).toString('utf8');
    expect(s).toContain('t="inlineStr"><is><t xml:space="preserve">=1+1</t>');
    expect(s).toContain('R&amp;D &lt;x&gt;');
    expect(s).not.toContain('<f>');
  });
});
