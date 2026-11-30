import { env } from '@/lib/env';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { createClient } from '@/lib/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user?.email || !isPlatformAdminEmail(user.email)) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const ownerId = id?.trim();
    if (!ownerId) {
      return NextResponse.json({ error: 'Owner id is required' }, { status: 400 });
    }

    if (ownerId === user.id) {
      return NextResponse.json(
        { error: 'Cannot delete your own admin account' },
        { status: 400 }
      );
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (serviceRoleKey && env.supabaseUrl) {
      const admin = createAdminClient(env.supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { error } = await admin.auth.admin.deleteUser(ownerId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ deleted: true });
    }

    const { error } = await supabase.rpc('rpc_platform_delete_owner', {
      p_owner_id: ownerId,
    });
    if (error) {
      const message = error.message || 'Could not delete owner';
      const status = message.includes('Not authorized') ? 403 : 400;
      return NextResponse.json({ error: message }, { status });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error('Delete owner error:', error);
    return NextResponse.json({ error: 'Could not delete owner' }, { status: 500 });
  }
}
