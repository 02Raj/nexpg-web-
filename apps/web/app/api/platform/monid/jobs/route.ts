import { requireMonidAdmin, noStore } from '@/lib/monid/auth';
import { hasMonidKey } from '@/lib/monid/client';
import { parseFilters } from '@/lib/monid/extract';
import { loadSettings, newCursor, spentToday } from '@/lib/monid/jobs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const JOB_COLUMNS =
  'id, created_by_email, created_at, updated_at, finished_at, filters, result_limit, status, phase, progress, cap_usd, max_calls, calls_used, actual_cost_usd, error';

/** Search history (newest first). The cursor (raw contact data in flight) is not returned. */
export async function GET() {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  const { data, error } = await auth.supabase.from('monid_search_jobs').select(JOB_COLUMNS).order('created_at', { ascending: false }).limit(50);
  if (error) return NextResponse.json({ error: 'Could not load searches. Is the Monid migration applied?' }, { status: 500 });
  return NextResponse.json({ jobs: data ?? [], configured: hasMonidKey() }, noStore);
}

/** Starts a search. Only one may run at a time; the browser then calls /step until it finishes. */
export async function POST(req: Request) {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  if (!hasMonidKey()) return NextResponse.json({ error: 'MONID_API_KEY is not set on the server.' }, { status: 424 });

  const parsed = parseFilters(await req.json().catch(() => null));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const settings = await loadSettings(auth.supabase);
  if ((await spentToday(auth.supabase)) >= settings.daily_cap_usd) {
    return NextResponse.json({ error: `Today's $${settings.daily_cap_usd} Monid limit is used up. Try again tomorrow.` }, { status: 429 });
  }

  const { data, error } = await auth.supabase
    .from('monid_search_jobs')
    .insert({
      created_by_email: auth.email,
      filters: parsed.filters as unknown as Record<string, unknown>,
      result_limit: parsed.limit,
      cap_usd: settings.per_search_cap_usd,
      max_calls: settings.max_calls_per_search,
      cursor: newCursor(parsed.filters) as unknown as Record<string, unknown>,
      progress: {},
    })
    .select(JOB_COLUMNS)
    .single();
  if (error?.code === '23505') return NextResponse.json({ error: 'A search is already running. Wait for it or cancel it.' }, { status: 409 });
  if (error || !data) return NextResponse.json({ error: 'Could not start the search.' }, { status: 500 });
  return NextResponse.json({ job: data }, { status: 201 });
}
