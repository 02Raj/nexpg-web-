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
  error?: { message?: string; code?: number; type?: string };
};

/**
 * Never answer 502/504 here: Cloudflare in front of www.runmypg.in swaps those for its own
 * "Bad gateway" page, so the admin would never see why the sync failed.
 * 424 = an upstream (Meta) dependency refused; 500 = our side failed.
 */
const UPSTREAM_FAILED = 424;

function metaHint(code?: number): string {
  if (code === 190) return 'The access token is expired or invalid — generate a long-lived Page access token.';
  if (code === 10 || code === 200) return 'The token lacks the leads_retrieval permission or is not a Page token for the page that owns the form.';
  if (code === 100) return 'A form ID in META_LEAD_FORM_IDS is wrong or not visible to this token.';
  return 'Check the Page token, form IDs and leads_retrieval permission.';
}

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
        const page = (await response.json().catch(() => ({}))) as GraphPage;
        if (!response.ok || page.error) {
          const metaMessage = page.error?.message ? ` Meta says: “${page.error.message}”.` : '';
          console.error(`[meta-sync] form ${formId} rejected (${response.status}):`, page.error ?? response.statusText);
          return NextResponse.json(
            { error: `Meta API rejected form ${formId} (${response.status}).${metaMessage} ${metaHint(page.error?.code)}` },
            { status: UPSTREAM_FAILED },
          );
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
  } catch (err) {
    console.error('[meta-sync] failed:', err);
    const raw = err && typeof err === 'object' && 'message' in err ? String((err as { message: unknown }).message) : '';
    const detail = /relation .* does not exist|platform_meta_leads/i.test(raw)
      ? 'The platform_meta_leads table is missing — apply migration 20261211100000_marketing_attribution.sql.'
      : /timeout|aborted/i.test(raw)
        ? 'Meta did not respond in time. Try again.'
        : raw || 'Check database migration, credentials and network access.';
    return NextResponse.json({ error: `Meta sync failed. ${detail}` }, { status: 500 });
  }
}
