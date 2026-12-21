import { requireMonidAdmin } from '@/lib/monid/auth';
import { lockJob, runStep } from '@/lib/monid/jobs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Runs one step (at most one Monid call) of a running search. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  const { id } = await ctx.params;
  const job = await lockJob(auth.supabase, id);
  if (!job) {
    const { data } = await auth.supabase.from('monid_search_jobs').select('status').eq('id', id).maybeSingle();
    if (!data) return NextResponse.json({ error: 'Search not found.' }, { status: 404 });
    return NextResponse.json({ busy: data.status === 'running', status: data.status }, { status: 202 });
  }
  const done = await runStep(auth.supabase, job);
  return NextResponse.json({
    job: {
      id: done.id,
      status: done.status,
      phase: done.phase,
      progress: done.progress,
      calls_used: done.calls_used,
      actual_cost_usd: Number(Number(done.actual_cost_usd).toFixed(6)),
      cap_usd: done.cap_usd,
      max_calls: done.max_calls,
      error: done.error,
    },
  });
}
