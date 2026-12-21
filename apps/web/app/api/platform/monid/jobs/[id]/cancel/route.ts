import { requireMonidAdmin } from '@/lib/monid/auth';
import { cancelJob } from '@/lib/monid/jobs';
import type { MonidSearchJob } from '@nexpg/shared';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Stops a running search. Places found so far are saved; no further Monid calls are made. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  // Claim the job so a step in flight cannot overwrite the cancel.
  const { data } = await auth.supabase
    .from('monid_search_jobs')
    .update({ step_lock_until: new Date(Date.now() + 70_000).toISOString() })
    .eq('id', id)
    .eq('status', 'running')
    .select('*')
    .maybeSingle();
  if (!data) return NextResponse.json({ error: 'This search is not running.' }, { status: 409 });
  await cancelJob(auth.supabase, data as MonidSearchJob);
  return NextResponse.json({ ok: true });
}
