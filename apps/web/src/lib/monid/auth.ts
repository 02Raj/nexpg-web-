import 'server-only';

import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

/**
 * Super-admin gate for every Monid route. A platform admin is required; if the server-only
 * MONID_ADMIN_EMAILS is set, the user must also be on that shorter list.
 * Database access still goes through RLS (public.is_platform_admin()).
 */
type Supabase = Awaited<ReturnType<typeof createClient>>;
export type MonidAuth = { error: NextResponse } | { error?: undefined; supabase: Supabase; email: string; userId: string };

export async function requireMonidAdmin(): Promise<MonidAuth> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return { error: NextResponse.json({ error: 'Not signed in' }, { status: 401 }) };
  const email = user.email.trim().toLowerCase();
  const extra = (process.env.MONID_ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (!isPlatformAdminEmail(email) || (extra.length > 0 && !extra.includes(email))) {
    return { error: NextResponse.json({ error: 'Not authorized' }, { status: 403 }) };
  }
  return { supabase, email, userId: user.id };
}

export const noStore = { headers: { 'Cache-Control': 'no-store' } };
