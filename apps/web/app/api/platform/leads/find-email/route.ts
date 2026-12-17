import { findLeadEmail } from '@/lib/lead-enrich';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { generatePersonalizedLeadEmail } from '@/lib/rapidrouter';
import { createClient } from '@/lib/supabase/server';
import type { GrowthLead } from '@nexpg/shared';
import { NextResponse } from 'next/server';

export const maxDuration = 30;

/**
 * Look for a real email for one lead: its own website (and contact page), then a Google search.
 * Never guesses an address. Saves what it found (or that nothing was found) on the lead.
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || !isPlatformAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { leadId?: string };
  const leadId = body.leadId?.trim();
  if (!leadId) return NextResponse.json({ error: 'leadId required' }, { status: 400 });

  const { data: lead, error } = await supabase
    .from('growth_leads')
    .select('*')
    .eq('id', leadId)
    .maybeSingle();

  if (error || !lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }

  const found = await findLeadEmail({
    name: lead.name,
    city: lead.city,
    phone: lead.phone,
    website: lead.website,
  });

  const now = new Date().toISOString();
  const updates: Partial<GrowthLead> = { email_checked_at: now, updated_at: now };
  if (found.email) {
    updates.email = found.email;
    updates.email_source = found.source;
    if (!lead.email_body) {
      try {
        const mail = await generatePersonalizedLeadEmail({
          name: lead.name,
          ownerName: lead.owner_name,
          city: lead.city,
          area: lead.area,
        });
        updates.email_body = `Subject: ${mail.subject}\n\n${mail.body}`;
      } catch {
        // the UI has a fallback template
      }
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from('growth_leads')
    .update(updates)
    .eq('id', leadId)
    .select('*')
    .single();

  if (updateError) {
    console.error('[api/platform/leads/find-email] update failed:', updateError);
    return NextResponse.json({ error: 'Could not save the email' }, { status: 500 });
  }

  return NextResponse.json({
    found: !!found.email,
    email: found.email,
    source: found.source,
    evidenceUrl: found.evidenceUrl,
    candidates: found.candidates,
    lead: updated,
  });
}
