import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { sendLeadOutreachEmail } from '@/lib/resend';
import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.email || !isPlatformAdminEmail(user.email)) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
    }

    const payload = (await req.json().catch(() => ({}))) as {
      leadId?: string;
      to?: string;
      subject?: string;
      headline?: string;
      body?: string;
    };

    const to = payload.to?.trim() ?? '';
    const subject = payload.subject?.trim() ?? '';
    const body = payload.body?.trim() ?? '';
    const headline = payload.headline?.trim() ?? '';
    const leadId = payload.leadId?.trim() ?? '';

    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return NextResponse.json({ error: 'Valid recipient email is required' }, { status: 400 });
    }
    if (!subject) {
      return NextResponse.json({ error: 'Subject is required' }, { status: 400 });
    }
    if (!body) {
      return NextResponse.json({ error: 'Email body is required' }, { status: 400 });
    }

    const result = await sendLeadOutreachEmail({
      to,
      subject,
      headline,
      body,
    });

    if (!result.ok) {
      console.error('[api/platform/leads/send-email] provider failed:', result.error);
      const status = result.skipped ? 503 : 502;
      return NextResponse.json(
        { error: result.skipped ? 'Email service unavailable' : 'Failed to send outreach email' },
        { status }
      );
    }

    let updatedLead = null;
    if (leadId) {
      const { data: existing } = await supabase
        .from('growth_leads')
        .select('status')
        .eq('id', leadId)
        .maybeSingle();

      const nextStatus = existing?.status === 'new' ? 'contacted' : existing?.status;
      const { data } = await supabase
        .from('growth_leads')
        .update({
          email: to,
          ...(nextStatus ? { status: nextStatus } : {}),
          last_contacted_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', leadId)
        .select()
        .maybeSingle();

      updatedLead = data ?? null;
    }

    return NextResponse.json({
      sent: true,
      id: result.id,
      lead: updatedLead,
    });
  } catch (error) {
    console.error('Send lead outreach email error:', error);
    return NextResponse.json({ error: 'Failed to send outreach email' }, { status: 500 });
  }
}
