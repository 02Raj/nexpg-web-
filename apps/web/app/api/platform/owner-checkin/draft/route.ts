import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { sarvamChatCompletion } from '@/lib/sarvam';
import { createClient } from '@/lib/supabase/server';
import { CHECKIN_STAGES, checkinDraft, checkinFacts, type CheckinDraft, type OwnerCheckinContext } from '@nexpg/shared/owner-checkin';
import { NextResponse } from 'next/server';

/**
 * POST { ownerId, ai?: boolean }
 * Returns the owner's usage snapshot and a first draft. With ai=true the
 * template is rewritten by Sarvam; if that fails the template is returned with a warning.
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email || !isPlatformAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  let body: { ownerId?: string; ai?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const ownerId = body.ownerId?.trim();
  if (!ownerId) return NextResponse.json({ error: 'ownerId required' }, { status: 400 });

  const { data, error } = await supabase.rpc('rpc_platform_owner_checkin_context', { p_owner_id: ownerId });
  if (error) {
    const missing = /function .* does not exist|Could not find the function/i.test(error.message);
    return NextResponse.json(
      { error: missing ? 'Apply migration 20261219100000_owner_checkin_emails.sql first.' : error.message },
      { status: missing ? 424 : 400 },
    );
  }

  const context = data as unknown as OwnerCheckinContext;
  const template = checkinDraft(context);
  let draft: CheckinDraft = template;
  let warning: string | null = null;

  if (body.ai) {
    try {
      draft = { ...template, ...(await aiRewrite(context, template)) };
    } catch (err) {
      warning = `AI rewrite unavailable (${err instanceof Error ? err.message : 'error'}). Showing the standard draft.`;
    }
  }

  return NextResponse.json({
    context,
    facts: checkinFacts(context),
    stageLabel: CHECKIN_STAGES[template.stage].label,
    stageTone: CHECKIN_STAGES[template.stage].tone,
    draft,
    warning,
  });
}

async function aiRewrite(c: OwnerCheckinContext, t: CheckinDraft): Promise<Pick<CheckinDraft, 'subject' | 'body'>> {
  const facts = checkinFacts(c)
    .map((f) => `- ${f.label}: ${f.value}`)
    .join('\n');
  const reply = await sarvamChatCompletion({
    maxTokens: 700,
    temperature: 0.4,
    messages: [
      {
        role: 'system',
        content: [
          'You write short check-in emails from Divyansh, founder of RunMyPG (PG/hostel management software for Indian owners), to one PG owner.',
          'Rules: plain simple English an Indian PG owner understands; warm, personal, specific to the facts; 2–3 short paragraphs, max 90 words;',
          'one clear next step that matches the button; no greeting line (added separately), no sign-off (added separately), no links, no markdown, no emojis;',
          'never invent features or numbers that are not in the facts; never promise discounts.',
          'Return ONLY JSON: {"subject": "...", "body": "..."} with paragraphs in body separated by a blank line.',
        ].join(' '),
      },
      {
        role: 'user',
        content: `Owner facts:\n${facts}\n\nWhere they are stuck: ${CHECKIN_STAGES[t.stage].label} (${t.reason})\nButton in the email: "${t.ctaLabel}"\n\nCurrent draft to improve:\nSubject: ${t.subject}\n\n${t.body}`,
      },
    ],
  });
  const json = reply.match(/\{[\s\S]*\}/)?.[0];
  if (!json) throw new Error('no JSON in reply');
  const parsed = JSON.parse(json) as { subject?: unknown; body?: unknown };
  const subject = typeof parsed.subject === 'string' ? parsed.subject.trim().slice(0, 200) : '';
  const text = typeof parsed.body === 'string' ? parsed.body.trim().slice(0, 3000) : '';
  if (!subject || text.length < 20) throw new Error('reply was empty');
  return { subject, body: text };
}
