import { requireMonidAdmin, noStore } from '@/lib/monid/auth';
import { loadSettings, MONID_CEILINGS } from '@/lib/monid/jobs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  return NextResponse.json({ settings: await loadSettings(auth.supabase), ceilings: MONID_CEILINGS }, noStore);
}

/** Lower or raise the spend limits, never above the hard ceilings. */
export async function PUT(req: Request) {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const num = (v: unknown, max: number, min: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? n : null;
  };
  const per = num(b.per_search_cap_usd, MONID_CEILINGS.per_search_cap_usd, 0);
  const daily = num(b.daily_cap_usd, MONID_CEILINGS.daily_cap_usd, 0);
  const calls = num(b.max_calls_per_search, MONID_CEILINGS.max_calls_per_search, 1);
  if (per == null || daily == null || calls == null || !Number.isInteger(calls)) {
    return NextResponse.json(
      { error: `Limits must be at most $${MONID_CEILINGS.per_search_cap_usd} per search, $${MONID_CEILINGS.daily_cap_usd} per day and ${MONID_CEILINGS.max_calls_per_search} calls.` },
      { status: 400 },
    );
  }
  const { error } = await auth.supabase
    .from('monid_settings')
    .upsert({ id: true, per_search_cap_usd: per, daily_cap_usd: daily, max_calls_per_search: calls, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: 'Could not save the limits.' }, { status: 500 });
  return NextResponse.json({ settings: await loadSettings(auth.supabase) });
}
