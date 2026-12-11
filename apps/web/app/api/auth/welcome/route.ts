import { sendWelcomeEmail } from '@/lib/resend';
import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

const NEW_USER_WINDOW_MS = 24 * 60 * 60 * 1000;

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (user.user_metadata?.welcome_email_sent === true) {
      return NextResponse.json({ sent: false, reason: 'already_sent' });
    }

    const createdAtMs = user.created_at ? new Date(user.created_at).getTime() : 0;
    if (!createdAtMs || Date.now() - createdAtMs > NEW_USER_WINDOW_MS) {
      return NextResponse.json({ sent: false, reason: 'not_new_user' });
    }

    const fullName =
      typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name
        : typeof user.user_metadata?.name === 'string'
          ? user.user_metadata.name
          : null;

    const result = await sendWelcomeEmail({
      email: user.email,
      fullName,
    });

    if (!result.ok) {
      if (result.skipped) {
        return NextResponse.json({ sent: false, reason: 'not_configured' });
      }
      console.error('Failed to send welcome email:', result.error);
      return NextResponse.json({ sent: false, error: 'Failed to send welcome email' }, { status: 424 });
    }

    await supabase.auth.updateUser({
      data: { welcome_email_sent: true },
    });

    return NextResponse.json({ sent: true, id: result.id });
  } catch (error) {
    console.error('Welcome email route error:', error);
    return NextResponse.json({ error: 'Failed to process welcome email' }, { status: 500 });
  }
}
