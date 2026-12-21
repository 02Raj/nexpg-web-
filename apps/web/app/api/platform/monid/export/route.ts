import { requireMonidAdmin } from '@/lib/monid/auth';
import { toCsv } from '@/lib/monid/extract';
import { toXlsx } from '@/lib/monid/xlsx';
import type { MonidLeadTier } from '@nexpg/shared';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const COLUMNS = [
  'tier',
  'business_name',
  'category',
  'state',
  'city',
  'locality',
  'address',
  'phone_e164',
  'email',
  'other_emails',
  'email_source_url',
  'whatsapp_status',
  'whatsapp_number',
  'whatsapp_source_url',
  'website',
  'site_status',
  'maps_url',
  'rating',
  'review_count',
  'in_growth_leads',
  'status',
  'follow_up_on',
  'last_contacted_at',
  'notes',
  'created_at',
];

const WA_LABEL: Record<string, string> = {
  published_on_website: 'Published on website (not a registration check)',
  confirmed_by_admin: 'Confirmed by admin',
  not_found: 'Not found',
};

/** Download leads as CSV or Excel. ?tier=premium|potential|basic, ?format=csv|xlsx, ?job=<id> */
export async function GET(req: Request) {
  const auth = await requireMonidAdmin();
  if (auth.error) return auth.error;
  const p = new URL(req.url).searchParams;
  let q = auth.supabase.from('monid_leads').select('*').order('tier').order('business_name').limit(5000);
  const tier = p.get('tier');
  if (tier && ['premium', 'potential', 'basic', 'no_contact'].includes(tier)) q = q.eq('tier', tier as MonidLeadTier);
  const job = p.get('job');
  if (job && /^[0-9a-f-]{36}$/i.test(job)) q = q.eq('job_id', job);
  const { data, error } = await q;
  if (error) return NextResponse.json({ error: 'Could not export leads.' }, { status: 500 });

  const rows = (data ?? []).map((l) => ({
    ...l,
    other_emails: (l.emails ?? []).filter((e) => e !== l.email).join('; '),
    whatsapp_status: WA_LABEL[l.whatsapp_status] ?? l.whatsapp_status,
    in_growth_leads: l.in_growth_leads ? 'yes' : 'no',
  }));
  const stamp = new Date().toISOString().slice(0, 10);
  const base = `monid-leads-${tier ?? 'all'}-${stamp}`;
  const headers = { 'Cache-Control': 'no-store' };
  if (p.get('format') === 'xlsx') {
    return new NextResponse(Buffer.from(toXlsx(rows, COLUMNS)), {
      headers: {
        ...headers,
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${base}.xlsx"`,
      },
    });
  }
  return new NextResponse(toCsv(rows, COLUMNS), {
    headers: { ...headers, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${base}.csv"` },
  });
}
