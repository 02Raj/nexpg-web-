import { env } from '@/lib/env';
import { CHECKIN_CTA_PATHS, buildOwnerEmail, publicSiteUrl } from '@/lib/owner-email';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { sendResendEmail } from '@/lib/resend';
import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

type Body = {
  ownerId?: string;
  subject?: string;
  headline?: string;
  body?: string;
  ctaLabel?: string;
  ctaPath?: string;
  stage?: string;
  /** Send even if this owner was emailed in the last 24 hours. */
  force?: boolean;
};

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email || !isPlatformAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  let input: Body;
  try {
    input = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const ownerId = input.ownerId?.trim();
  const subject = (input.subject ?? '').trim();
  const headline = (input.headline ?? '').trim();
  const text = (input.body ?? '').trim();
  const ctaPath = (CHECKIN_CTA_PATHS as readonly string[]).includes(input.ctaPath ?? '') ? input.ctaPath! : null;
  const ctaLabel = ctaPath ? (input.ctaLabel ?? '').trim().slice(0, 60) : '';

  if (!ownerId) return NextResponse.json({ error: 'ownerId required' }, { status: 400 });
  if (!subject || subject.length > 200) return NextResponse.json({ error: 'Subject must be 1–200 characters.' }, { status: 400 });
  if (headline.length > 200) return NextResponse.json({ error: 'Headline is too long.' }, { status: 400 });
  if (text.length < 10 || text.length > 5000) return NextResponse.json({ error: 'Write a body of 10–5000 characters.' }, { status: 400 });

  // The address always comes from the database, never from the browser.
  const { data: owner, error: ownerErr } = await supabase
    .from('owner_profiles')
    .select('id, email, is_active')
    .eq('id', ownerId)
    .maybeSingle();
  if (ownerErr) return NextResponse.json({ error: ownerErr.message }, { status: 400 });
  if (!owner?.email) return NextResponse.json({ error: 'Owner not found' }, { status: 404 });

  const { data: recent, error: recentErr } = await supabase
    .from('platform_owner_emails')
    .select('sent_at')
    .eq('owner_id', ownerId)
    .gte('sent_at', new Date(Date.now() - 24 * 3600 * 1000).toISOString())
    .order('sent_at', { ascending: false })
    .limit(1);
  if (recentErr) {
    return NextResponse.json({ error: 'Apply migration 20261219100000_owner_checkin_emails.sql first.' }, { status: 424 });
  }
  const lastSent = recent?.[0]?.sent_at as string | undefined;
  if (lastSent && Date.now() - new Date(lastSent).getTime() < 2 * 60 * 1000) {
    return NextResponse.json({ error: 'Just sent an email to this owner. Wait a couple of minutes.' }, { status: 429 });
  }
  if (lastSent && !input.force) {
    return NextResponse.json({ error: 'This owner was emailed in the last 24 hours.', needsConfirm: true, lastSent }, { status: 409 });
  }

  const email = buildOwnerEmail({ headline, body: text, ctaLabel, ctaPath, siteUrl: publicSiteUrl(env.siteUrl) });
  const sent = await sendResendEmail({ to: owner.email, subject, html: email.html, text: email.text, replyTo: 'hello@runmypg.in' });
  if (!sent.ok) {
    return NextResponse.json({ error: sent.error }, { status: sent.skipped ? 424 : 500 });
  }

  const { error: logErr } = await supabase.from('platform_owner_emails').insert({
    owner_id: ownerId,
    to_email: owner.email,
    stage: (input.stage ?? 'custom').slice(0, 40),
    subject,
    headline,
    body: text,
    cta_label: ctaLabel || null,
    cta_path: ctaPath,
    resend_id: sent.id || null,
  });
  if (logErr) console.error('[owner-checkin] sent but could not log:', logErr.message);

  return NextResponse.json({ sent: true, id: sent.id, to: owner.email });
}
