import { createClient } from '@/lib/supabase/server';
import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';

/**
 * Decides, once per account, whether a Google (OAuth) sign-in just created a new account, so the
 * browser can send Meta CompleteRegistration. Email signups are counted on the signup page instead,
 * so they are never counted here. Existing users, old accounts and repeat callbacks get track:false.
 */
const NEW_ACCOUNT_WINDOW_MS = 15 * 60 * 1000;

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ track: false }, { status: 401 });

    const provider = typeof user.app_metadata?.provider === 'string' ? user.app_metadata.provider : 'email';
    if (provider === 'email') return NextResponse.json({ track: false, reason: 'email_signup' });
    if (user.user_metadata?.meta_registration_tracked === true) {
      return NextResponse.json({ track: false, reason: 'already_tracked' });
    }
    const createdAt = user.created_at ? new Date(user.created_at).getTime() : 0;
    if (!createdAt || Date.now() - createdAt > NEW_ACCOUNT_WINDOW_MS) {
      return NextResponse.json({ track: false, reason: 'not_new' });
    }

    const { error: flagError } = await supabase.auth.updateUser({ data: { meta_registration_tracked: true } });
    if (flagError) return NextResponse.json({ track: false, reason: 'flag_failed' });

    const eventId = `reg_${createHash('sha256').update(`runmypg-reg:${user.id}`).digest('hex').slice(0, 32)}`;
    return NextResponse.json({ track: true, eventId, method: provider === 'google' ? 'google' : 'email' });
  } catch {
    return NextResponse.json({ track: false }, { status: 500 });
  }
}
