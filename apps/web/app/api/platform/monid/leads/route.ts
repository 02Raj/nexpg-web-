import { requireMonidAdmin, noStore } from '@/lib/monid/auth';
import type { MonidLead, MonidLeadStatus, MonidLeadTier } from '@nexpg/shared';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const TIERS: MonidLeadTier[] = ['premium', 'potential', 'basic', 'no_contact'];
const MONID_STATUSES: MonidLeadStatus[] = [
  'new',
  'contacted',
  'interested',
  'follow_up',
  'demo_scheduled',
  'signed_up',
  'not_interested',
  'invalid_contact',
];

/** Leads with optional tier / status / city / job / text filters. */
export async function GET(req: Request) {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  const p = new URL(req.url).searchParams;
  let q = auth.supabase.from('monid_leads').select('*').order('created_at', { ascending: false }).limit(1000);
  const tier = p.get('tier');
  if (tier && TIERS.includes(tier as MonidLeadTier)) q = q.eq('tier', tier as MonidLeadTier);
  const status = p.get('status');
  if (status && MONID_STATUSES.includes(status as MonidLeadStatus)) q = q.eq('status', status as MonidLeadStatus);
  const job = p.get('job');
  if (job && /^[0-9a-f-]{36}$/i.test(job)) q = q.eq('job_id', job);
  const city = p.get('city')?.trim();
  if (city) q = q.ilike('city', `%${city.replace(/[%_,()]/g, '')}%`);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: 'Could not load leads. Is the Monid migration applied?' }, { status: 500 });
  return NextResponse.json({ leads: data ?? [] }, noStore);
}

/** Outreach updates only: status, notes, follow-up date, contacted time, or a manual WhatsApp confirmation. */
export async function PATCH(req: Request) {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const id = typeof b?.id === 'string' ? b.id : '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Missing lead id.' }, { status: 400 });

  const patch: Partial<MonidLead> = { updated_at: new Date().toISOString() };
  if (b!.status !== undefined) {
    if (!MONID_STATUSES.includes(b!.status as MonidLeadStatus)) return NextResponse.json({ error: 'Unknown status.' }, { status: 400 });
    patch.status = b!.status as MonidLeadStatus;
    if (patch.status === 'contacted') patch.last_contacted_at = new Date().toISOString();
  }
  if (b!.notes !== undefined) patch.notes = typeof b!.notes === 'string' ? b!.notes.slice(0, 2000) : null;
  if (b!.follow_up_on !== undefined) {
    const d = b!.follow_up_on;
    if (d !== null && !(typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))) return NextResponse.json({ error: 'Bad follow-up date.' }, { status: 400 });
    patch.follow_up_on = d as string | null;
  }
  if (b!.contacted === true) patch.last_contacted_at = new Date().toISOString();
  if (b!.whatsapp_confirmed !== undefined) {
    // Set by an admin who checked the number in WhatsApp themselves. Undo returns it to the website evidence.
    const { data: lead } = await auth.supabase.from('monid_leads').select('whatsapp_number, whatsapp_source_url, phone_e164').eq('id', id).maybeSingle();
    if (!lead) return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });
    if (b!.whatsapp_confirmed === true) {
      patch.whatsapp_status = 'confirmed_by_admin';
      if (!lead.whatsapp_number) patch.whatsapp_number = lead.phone_e164;
    } else {
      patch.whatsapp_status = lead.whatsapp_source_url ? 'published_on_website' : 'not_found';
      if (!lead.whatsapp_source_url) patch.whatsapp_number = null;
    }
  }
  const { data, error } = await auth.supabase.from('monid_leads').update(patch).eq('id', id).select('*').maybeSingle();
  if (error || !data) return NextResponse.json({ error: 'Could not update the lead.' }, { status: 500 });
  return NextResponse.json({ lead: data });
}

export async function DELETE(req: Request) {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  const id = new URL(req.url).searchParams.get('id') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: 'Missing lead id.' }, { status: 400 });
  const { error } = await auth.supabase.from('monid_leads').delete().eq('id', id);
  if (error) return NextResponse.json({ error: 'Could not delete the lead.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
