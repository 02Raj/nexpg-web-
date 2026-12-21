import 'server-only';

/**
 * Server-only Monid client. The key comes from MONID_API_KEY and is never returned or logged.
 * Only the endpoints approved for the Lead Finder are reachable from here.
 */
const BASE = 'https://api.monid.ai';

export const MONID_TOOLS = {
  discover: { provider: 'crawl4ai', endpoint: '/google/maps-places' },
  fetch: { provider: 'tinyfish', endpoint: '/free/fetch' },
} as const;
export type MonidToolKey = keyof typeof MONID_TOOLS;

export class MonidError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly httpStatus: number,
  ) {
    super(message);
  }
}

export function hasMonidKey(): boolean {
  return Boolean(process.env.MONID_API_KEY?.trim());
}

function key(): string {
  const k = process.env.MONID_API_KEY?.trim();
  if (!k) throw new MonidError('Monid is not configured on the server (MONID_API_KEY).', 'NOT_CONFIGURED', 424);
  return k;
}

const FRIENDLY: Record<string, string> = {
  UNAUTHENTICATED: 'The Monid API key was rejected. Check MONID_API_KEY.',
  INSUFFICIENT_SCOPE: 'The Monid API key lacks a needed permission.',
  WALLET_INSUFFICIENT_FUNDS: 'The Monid balance is too low for this call.',
  MAX_COST_EXCEEDED: 'Monid refused the call because it would cost more than allowed.',
  RATE_LIMITED: 'Monid is rate limiting requests. Try again in a minute.',
  VALIDATION_FAILED: 'Monid rejected the request input.',
};

type Json = Record<string, unknown>;

async function request(method: 'GET' | 'POST', path: string, body: unknown, timeoutMs: number): Promise<{ status: number; json: Json }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
      cache: 'no-store',
    });
    const json = (await res.json().catch(() => ({}))) as Json;
    return { status: res.status, json };
  } catch (err) {
    if (err instanceof MonidError) throw err;
    const aborted = (err as { name?: string })?.name === 'AbortError';
    throw new MonidError(aborted ? 'Monid did not answer in time.' : 'Could not reach Monid.', aborted ? 'TIMEOUT' : 'NETWORK', 504);
  } finally {
    clearTimeout(timer);
  }
}

function errorFrom(status: number, json: Json): MonidError {
  const code = typeof json.errorCode === 'string' ? json.errorCode : status === 401 ? 'UNAUTHENTICATED' : `HTTP_${status}`;
  return new MonidError(FRIENDLY[code] ?? (typeof json.message === 'string' ? json.message.slice(0, 200) : 'Monid request failed.'), code, status);
}

const usd = (v: unknown): number => {
  if (v == null) return 0;
  if (typeof v === 'object') return Number((v as { value?: unknown }).value ?? 0);
  return Number(v);
};

/** Worst-case cost of one call from an inspect price. Null for price shapes we do not understand. */
export function estimateFromPrice(price: unknown, maxResults = 1): number | null {
  if (!price || typeof price !== 'object') return null;
  const p = price as Json;
  const base = (p.default && typeof p.default === 'object' ? p.default : p) as Json;
  let est: number | null = null;
  if (base.type === 'PER_CALL') est = usd(base.amount);
  else if (base.type === 'PER_RESULT') est = usd(base.flatFee) + usd(base.amount) * maxResults;
  return est != null && Number.isFinite(est) && est >= 0 ? est : null;
}

const priceCache = new Map<string, { at: number; price: unknown }>();

/** Live price from POST /v1/inspect (free), cached for an hour. */
export async function priceOf(tool: MonidToolKey): Promise<unknown> {
  const { provider, endpoint } = MONID_TOOLS[tool];
  const cacheKey = `${provider} ${endpoint}`;
  const hit = priceCache.get(cacheKey);
  if (hit && Date.now() - hit.at < 3_600_000) return hit.price;
  const r = await request('POST', '/v1/inspect', { provider, endpoint }, 15_000);
  if (r.status !== 200) throw errorFrom(r.status, r.json);
  priceCache.set(cacheKey, { at: Date.now(), price: r.json.price });
  return r.json.price;
}

export async function walletBalance(): Promise<{ balanceUsd: number; heldUsd: number }> {
  const r = await request('GET', '/v1/wallet/balance', undefined, 10_000);
  if (r.status !== 200) throw errorFrom(r.status, r.json);
  return { balanceUsd: usd(r.json.balance), heldUsd: usd(r.json.held) };
}

export type RunResult = {
  httpStatus: number;
  runId: string | null;
  status: string; // COMPLETED | FAILED | RUNNING | REJECTED
  providerHttpStatus: number | null;
  output: Json | null;
  costUsd: number;
  resultCount: number | null;
  errorCode: string | null;
};

function toRunResult(httpStatus: number, json: Json): RunResult {
  const pr = (json.providerResponse ?? {}) as Json;
  return {
    httpStatus,
    runId: typeof json.runId === 'string' ? json.runId : null,
    status: typeof json.status === 'string' ? json.status : 'FAILED',
    providerHttpStatus: typeof pr.httpStatus === 'number' ? pr.httpStatus : null,
    output: json.output && typeof json.output === 'object' ? (json.output as Json) : null,
    costUsd: usd(json.cost),
    resultCount: typeof json.resultCount === 'number' ? json.resultCount : null,
    errorCode: typeof json.errorCode === 'string' ? json.errorCode : null,
  };
}

export async function getRun(runId: string): Promise<RunResult> {
  const r = await request('GET', `/v1/runs/${encodeURIComponent(runId)}`, undefined, 10_000);
  if (r.status !== 200) throw errorFrom(r.status, r.json);
  return toRunResult(200, r.json);
}

/**
 * POST /v1/run. Rejected requests (no run was created) are retried once after a pause only for
 * rate limiting; a request that created a run is never re-sent, so nothing is billed twice.
 * Async (202) runs are polled until `waitMs`; if still running, the caller gets status RUNNING + runId.
 */
export async function runTool(tool: MonidToolKey, input: Json, opts: { timeoutMs: number; waitMs: number }): Promise<RunResult> {
  const { provider, endpoint } = MONID_TOOLS[tool];
  let r = await request('POST', '/v1/run', { provider, endpoint, input }, opts.timeoutMs);
  if ((r.status === 429 || r.json.errorCode === 'RATE_LIMITED') && !r.json.runId) {
    await new Promise((s) => setTimeout(s, 2000));
    r = await request('POST', '/v1/run', { provider, endpoint, input }, opts.timeoutMs);
  }
  if (!r.json.runId && r.status >= 400) {
    const err = errorFrom(r.status, r.json);
    return { httpStatus: r.status, runId: null, status: 'REJECTED', providerHttpStatus: null, output: null, costUsd: 0, resultCount: null, errorCode: err.code };
  }
  let result = toRunResult(r.status, r.json);
  const deadline = Date.now() + opts.waitMs;
  while (result.runId && (result.status === 'RUNNING' || result.status === 'READY') && Date.now() < deadline) {
    await new Promise((s) => setTimeout(s, 2500));
    result = await getRun(result.runId);
  }
  return result;
}

export function friendlyRunError(code: string | null): string {
  return (code && FRIENDLY[code]) || 'Monid could not run the request.';
}
