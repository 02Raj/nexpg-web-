import { requireMonidAdmin, noStore } from '@/lib/monid/auth';
import { hasMonidKey, MonidError, walletBalance } from '@/lib/monid/client';
import { loadSettings, spentToday } from '@/lib/monid/jobs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Actual spend (from Monid's billed cost per call), live wallet balance and cost per qualified lead. */
export async function GET() {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  const db = auth.supabase;

  const [calls, leads, settings, today] = await Promise.all([
    db.from('monid_api_calls').select('provider, cost_usd, estimated_cost_usd, run_status, created_at').order('created_at', { ascending: false }).limit(5000),
    db.from('monid_leads').select('tier'),
    loadSettings(db),
    spentToday(db),
  ]);
  if (calls.error || leads.error) return NextResponse.json({ error: 'Could not load usage. Is the Monid migration applied?' }, { status: 500 });

  const byProvider: Record<string, { calls: number; costUsd: number }> = {};
  let total = 0;
  for (const c of calls.data ?? []) {
    const cost = Number(c.cost_usd) || 0;
    total += cost;
    const k = c.provider;
    byProvider[k] ??= { calls: 0, costUsd: 0 };
    byProvider[k].calls += 1;
    byProvider[k].costUsd += cost;
  }
  const tiers: Record<string, number> = { premium: 0, potential: 0, basic: 0, no_contact: 0 };
  for (const l of leads.data ?? []) tiers[l.tier] = (tiers[l.tier] ?? 0) + 1;
  const qualified = tiers.premium + tiers.potential;

  let wallet: { balanceUsd: number; heldUsd: number } | null = null;
  let walletError: string | null = null;
  if (hasMonidKey()) {
    try {
      wallet = await walletBalance();
    } catch (err) {
      walletError = err instanceof MonidError ? err.message : 'Could not read the Monid balance.';
    }
  } else walletError = 'MONID_API_KEY is not set on the server.';

  return NextResponse.json(
    {
      totalCostUsd: Number(total.toFixed(6)),
      todayCostUsd: Number(today.toFixed(6)),
      calls: (calls.data ?? []).length,
      byProvider,
      tiers,
      qualifiedLeads: qualified,
      costPerQualifiedUsd: qualified > 0 ? Number((total / qualified).toFixed(6)) : null,
      wallet,
      walletError,
      settings,
      autoReload: false,
      paidEnrichment: { hunter: false, anymailfinder: false, tilionSessions: false },
    },
    noStore,
  );
}
