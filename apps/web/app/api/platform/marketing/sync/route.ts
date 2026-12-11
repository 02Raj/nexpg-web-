import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { createClient } from '@/lib/supabase/server';
import { normalizeEmail, normalizePhone, type MetaLeadInput } from '@/lib/meta-csv';
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

type GraphLead = {
  id: string;
  created_time: string;
  ad_id?: string;
  field_data?: { name: string; values: string[] }[];
};
type GraphPage = {
  data?: GraphLead[];
  paging?: { cursors?: { after?: string }; next?: string };
  error?: { message?: string };
};

function config() {
  const formIds = (process.env.META_LEAD_FORM_IDS ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const token = process.env.META_PAGE_ACCESS_TOKEN?.trim() ?? '';
  const version = process.env.META_GRAPH_API_VERSION?.trim() || 'v27.0';
  return {
    formIds,
    token,
    version,
    ready: formIds.length > 0 && formIds.every((id) => /^\d+$/.test(id)) && token.length > 20 && !token.startsWith('replace_') && /^v\d+\.\d+$/.test(version),
  };
}

async function authorizedClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, allowed: Boolean(user?.email && isPlatformAdminEmail(user.email)) };
}

export async function GET() {
  const { allowed } = await authorizedClient();
  if (!allowed) return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  const { ready, formIds } = config();
  return NextResponse.json({ configured: ready, formCount: ready ? formIds.length : 0 });
}

export async function POST() {
  const { supabase, allowed } = await authorizedClient();
  if (!allowed) return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  const { ready, formIds, token, version } = config();
  if (!ready) return NextResponse.json({ error: 'Meta credentials are not configured yet.' }, { status: 409 });

  let processed = 0;
  let pages = 0;
  let hasMore = false;
  try {
    for (const formId of formIds) {
      let after: string | undefined;
      do {
        const url = new URL(`https://graph.facebook.com/${version}/${formId}/leads`);
        url.searchParams.set('fields', 'id,created_time,ad_id,field_data');
        url.searchParams.set('limit', '100');
        if (after) url.searchParams.set('after', after);
        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
          signal: AbortSignal.timeout(12_000),
        });
        const page = await response.json() as GraphPage;
        if (!response.ok || page.error) {
          return NextResponse.json({ error: `Meta API rejected the request (${response.status}). Check Page token, form ID, and leads_retrieval permission.` }, { status: 502 });
        }
        const leads: MetaLeadInput[] = (page.data ?? []).map((lead) => {
          const fields = new Map((lead.field_data ?? []).map((f) => [f.name.toLowerCase(), f.values?.[0] ?? '']));
          return {
            external_id: `meta:${lead.id}`,
            source: 'api' as const,
            full_name: fields.get('full_name') || fields.get('name') || 'Meta lead',
            email: normalizeEmail(fields.get('email')),
            phone: normalizePhone(fields.get('phone_number') || fields.get('phone')),
            campaign: lead.ad_id ? `Meta ad ${lead.ad_id}` : 'Meta Lead Ad',
            submitted_at: Number.isFinite(Date.parse(lead.created_time)) ? new Date(lead.created_time).toISOString() : new Date().toISOString(),
          };
        }).filter((lead) => Boolean(lead.email || lead.phone));
        if (leads.length) {
          const { error } = await supabase.from('platform_meta_leads').upsert(leads, { onConflict: 'external_id', ignoreDuplicates: true });
          if (error) throw error;
          processed += leads.length;
        }
        pages++;
        after = page.paging?.next ? page.paging.cursors?.after : undefined;
        hasMore = Boolean(after);
      } while (after && pages < 10);
      if (pages >= 10) break;
    }
    return NextResponse.json({ processed, pages, hasMore });
  } catch {
    return NextResponse.json({ error: 'Meta sync failed. Check database migration, credentials, and network access.' }, { status: 502 });
  }
}
