import { phoneKey } from '@/lib/lead-contacts';
import { isPlatformAdminEmail } from '@/lib/platform-admin';
import { generatePersonalizedLeadPitch } from '@/lib/rapidrouter';
import { createClient } from '@/lib/supabase/server';
import type { GrowthLead } from '@nexpg/shared';
import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || !isPlatformAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const city = searchParams.get('city');
  const status = searchParams.get('status');

  let query = supabase
    .from('growth_leads')
    .select('*')
    .order('created_at', { ascending: false });

  if (city && city !== 'all') {
    query = query.ilike('city', `%${city}%`);
  }
  if (status && status !== 'all') {
    query = query.eq('status', status as GrowthLead['status']);
  }

  const { data, error } = await query;
  if (error) {
    // If table doesn't exist yet, return empty list gracefully
    return NextResponse.json({ leads: [] });
  }

  const rawLeads = data ?? [];

  // Check for auto-conversion: match registered owner phones
  try {
    const { data: owners } = await supabase
      .from('owner_profiles')
      .select('phone, email');

    const registeredPhones = new Set(
      (owners ?? [])
        .map((o) => (o.phone ? o.phone.replace(/\D/g, '').slice(-10) : ''))
        .filter((p) => p.length === 10)
    );
    const registeredEmails = new Set(
      (owners ?? []).map((o) => (o.email ?? '').trim().toLowerCase()).filter(Boolean)
    );

    const leadsToConvert = rawLeads.filter(
      (l) =>
        l.status !== 'converted' &&
        ((l.phone && registeredPhones.has(l.phone.replace(/\D/g, '').slice(-10))) ||
          (l.email && registeredEmails.has(l.email.trim().toLowerCase())))
    );

    if (leadsToConvert.length > 0) {
      const idsToUpdate = leadsToConvert.map((l) => l.id);
      await supabase
        .from('growth_leads')
        .update({
          status: 'converted',
          updated_at: new Date().toISOString(),
          notes: 'Auto-converted: owner registered on RunMyPG',
        })
        .in('id', idsToUpdate);

      leadsToConvert.forEach((l) => {
        l.status = 'converted';
        l.notes = 'Auto-converted: owner registered on RunMyPG';
      });
    }
  } catch {
    // Non-blocking conversion check
  }

  return NextResponse.json({ leads: rawLeads });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || !isPlatformAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  let body: {
    leads?: Array<{
      name: string;
      owner_name?: string;
      phone?: string;
      email?: string;
      city: string;
      area?: string;
      source?: string;
      notes?: string;
      email_body?: string;
    }>;
    generateAiPitch?: boolean;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const incoming = body.leads ?? [];
  if (incoming.length === 0) {
    return NextResponse.json({ error: 'No leads provided' }, { status: 400 });
  }

  for (const l of incoming) {
    const key = phoneKey(l.phone);
    const email = l.email?.trim().toLowerCase() || '';
    if (!l.name?.trim() || !l.city?.trim()) {
      return NextResponse.json({ error: 'PG name and city are required' }, { status: 400 });
    }
    if (!key && !email) {
      return NextResponse.json({ error: 'Add a 10-digit phone number or an email' }, { status: 400 });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'That email does not look right' }, { status: 400 });
    }
  }

  // Duplicate check: same phone (last 10 digits) or same email already in the list.
  const keys = incoming.map((l) => phoneKey(l.phone)).filter((k): k is string => !!k);
  const emails = incoming.map((l) => l.email?.trim().toLowerCase()).filter((e): e is string => !!e);
  if (keys.length > 0 || emails.length > 0) {
    const filters = [
      keys.length ? `phone_key.in.(${keys.join(',')})` : null,
      ...emails.map((e) => `email.ilike.${e.replace(/[,()*%_\\]/g, '')}`),
    ].filter(Boolean);
    const { data: existing } = await supabase
      .from('growth_leads')
      .select('id, name, city, phone_key, email')
      .or(filters.join(','))
      .limit(1);
    if (existing && existing.length > 0) {
      const dup = existing[0];
      return NextResponse.json(
        { error: `Already in your list: ${dup.name} (${dup.city})`, duplicateId: dup.id },
        { status: 409 }
      );
    }
  }

  const processed = await Promise.all(
    incoming.map(async (l) => {
      let pitch: string | null = null;
      if (body.generateAiPitch) {
        try {
          pitch = !phoneKey(l.phone) ? null : await generatePersonalizedLeadPitch({
            name: l.name,
            ownerName: l.owner_name,
            city: l.city,
            area: l.area,
          });
        } catch {
          pitch = null;
        }
      }
      return {
        name: l.name.trim(),
        owner_name: l.owner_name?.trim() || null,
        phone: phoneKey(l.phone),
        email: l.email?.trim().toLowerCase() || null,
        email_source: l.email?.trim() ? ('manual' as const) : null,
        city: l.city.trim(),
        area: l.area?.trim() || null,
        source: l.source || 'manual',
        status: 'new',
        ai_pitch: pitch,
        email_body: l.email_body || null,
        notes: l.notes || null,
      };
    })
  );

  const { data, error } = await supabase
    .from('growth_leads')
    .insert(processed)
    .select('*');

  if (error) {
    console.error('[api/platform/leads] insert failed:', error);
    if (error.code === '23505') {
      return NextResponse.json({ error: 'This PG is already in your list' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Could not save leads' }, { status: 500 });
  }

  return NextResponse.json({ inserted: data?.length ?? 0, leads: data ?? [] });
}

export async function PATCH(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || !isPlatformAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }

  let body: {
    id: string;
    status?: string;
    email?: string;
    ai_pitch?: string;
    email_body?: string;
    notes?: string;
    last_contacted_at?: string;
    phone?: string;
    do_not_contact?: boolean;
    touch_count?: number;
    next_follow_up_on?: string | null;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.id) {
    return NextResponse.json({ error: 'id required' }, { status: 400 });
  }

  const updates: Partial<GrowthLead> = { updated_at: new Date().toISOString() };
  if (body.status) updates.status = body.status as GrowthLead['status'];
  if (body.email !== undefined) {
    const email = (body.email ?? '').trim().toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'That email does not look right' }, { status: 400 });
    }
    updates.email = email || null;
    updates.email_source = email ? 'manual' : null;
  }
  if (body.phone !== undefined) {
    const key = phoneKey(body.phone);
    if (body.phone && !key) {
      return NextResponse.json({ error: 'Enter a 10-digit phone number' }, { status: 400 });
    }
    updates.phone = key;
  }
  if (body.do_not_contact !== undefined) updates.do_not_contact = !!body.do_not_contact;
  if (body.touch_count !== undefined) updates.touch_count = Math.max(0, Math.floor(Number(body.touch_count) || 0));
  if (body.next_follow_up_on !== undefined) {
    const d = body.next_follow_up_on;
    if (d !== null && !/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      return NextResponse.json({ error: 'Invalid follow-up date' }, { status: 400 });
    }
    updates.next_follow_up_on = d;
  }
  if (body.ai_pitch !== undefined) updates.ai_pitch = body.ai_pitch;
  if (body.email_body !== undefined) updates.email_body = body.email_body;
  if (body.notes !== undefined) updates.notes = body.notes;
  if (body.last_contacted_at !== undefined) updates.last_contacted_at = body.last_contacted_at;

  const { data, error } = await supabase
    .from('growth_leads')
    .update(updates)
    .eq('id', body.id)
    .select('*')
    .single();

  if (error) {
    console.error('[api/platform/leads] update failed:', error);
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Another lead already has this phone number' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Could not update lead' }, { status: 500 });
  }

  return NextResponse.json({ lead: data });
}
