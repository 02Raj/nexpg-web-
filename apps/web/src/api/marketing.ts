import { getSupabase } from '@/lib/supabase/client';
import type { PlatformMetaLead } from '@nexpg/shared/database';

export type MarketingFunnel = {
  ad_visitors: number;
  ad_visitors_7d: number;
  ad_owners: number;
  ad_owners_7d: number;
  ad_owner_rows: {
    id: string;
    full_name: string | null;
    email: string;
    created_at: string;
    signup_utm_source: string | null;
    signup_utm_campaign: string | null;
  }[];
};

export async function fetchMarketing() {
  const supabase = getSupabase();
  const [leads, settings, funnel] = await Promise.all([
    supabase.from('platform_meta_leads').select('*').order('submitted_at', { ascending: false }).limit(1000),
    supabase.from('platform_marketing_settings').select('*').eq('id', true).single(),
    supabase.rpc('rpc_platform_marketing_funnel'),
  ]);
  if (leads.error) throw leads.error;
  if (settings.error) throw settings.error;
  if (funnel.error) throw funnel.error;
  return {
    leads: (leads.data ?? []) as PlatformMetaLead[],
    spend: Number(settings.data.ad_spend_inr),
    funnel: funnel.data as MarketingFunnel,
  };
}

export async function saveMarketingLeads(leads: Omit<PlatformMetaLead, 'id' | 'created_at' | 'created_by'>[]) {
  const { error } = await getSupabase().from('platform_meta_leads').upsert(leads, { onConflict: 'external_id', ignoreDuplicates: true });
  if (error) throw error;
}

export async function deleteMarketingLead(id: string) {
  const { error } = await getSupabase().from('platform_meta_leads').delete().eq('id', id);
  if (error) throw error;
}

export async function saveMarketingSpend(value: number) {
  const { error } = await getSupabase().from('platform_marketing_settings').update({ ad_spend_inr: value, updated_at: new Date().toISOString() }).eq('id', true);
  if (error) throw error;
}
