import { getSupabase } from '@/lib/supabase/client';
import { todayIST } from '@/lib/format';
import { addMonths, monthlyProfit, type LateFeeRules } from '@nexpg/shared/operations';
import type {
  Bed,
  DepositDeduction,
  Building,
  BuildingStaff,
  Expense,
  ExpenseCategory,
  InvoiceCharge,
  InvoicePayment,
  MonthlyInvoice,
  PaymentMode,
  TenantBedMove,
  OccupancyCell,
  Room,
  SecurityDeposit,
  SupportTicket,
  GuestStay,
  Tenant,
  DocKind,
  Enquiry,
  EnquirySource,
  StaffMember,
  StaffRole,
  TenantDocument,
} from '@/types/database';
import { DOC_MIME_TYPES, MAX_DOC_BYTES, TENANT_DOCS_BUCKET, docStoragePath } from '@nexpg/shared/frontdesk';

/** Money received so far on a bill (older rows without amount_paid: all or nothing). */
export function amountPaidOf(inv: Pick<MonthlyInvoice, 'amount' | 'status' | 'amount_paid'>): number {
  if (inv.status === 'paid') return Number(inv.amount);
  return Number(inv.amount_paid ?? 0);
}

/** What the tenant still owes on a bill. */
export function balanceOf(inv: Pick<MonthlyInvoice, 'amount' | 'status' | 'amount_paid'>): number {
  return Math.max(0, Math.round((Number(inv.amount) - amountPaidOf(inv)) * 100) / 100);
}

export async function fetchBuildings() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('pg_buildings')
    .select('*')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data as Building[];
}

export async function createBuilding(input: {
  name: string;
  city: string;
  state: string;
  address?: string;
  billing_date: number;
}) {
  const supabase = getSupabase();
  const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
  if (sessionError) throw sessionError;
  const ownerId = sessionData.user?.id;
  if (!ownerId) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('pg_buildings')
    .insert({
      owner_id: ownerId,
      name: input.name.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      address: input.address?.trim() || null,
      billing_date: input.billing_date,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Building;
}

export async function updateBillingDate(buildingId: string, billingDate: number) {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('pg_buildings')
    .update({ billing_date: billingDate })
    .eq('id', buildingId);
  if (error) throw error;
}

/** UPI details tenants pay rent to; empty clears them. */
export async function updateBuildingUpi(buildingId: string, upiId: string | null, payeeName: string | null) {
  const { data, error } = await getSupabase()
    .from('pg_buildings')
    .update({ upi_id: upiId, upi_payee_name: payeeName })
    .eq('id', buildingId)
    .select('*')
    .single();
  if (error) throw error;
  return data as Building;
}

export async function fetchBuilding(buildingId: string) {
  const { data, error } = await getSupabase().from('pg_buildings').select('*').eq('id', buildingId).single();
  if (error) throw error;
  return data as Building;
}

export async function updateBuildingLogo(buildingId: string, logoUrl: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('pg_buildings')
    .update({ logo_url: logoUrl })
    .eq('id', buildingId)
    .select('*')
    .single();
  if (error) throw error;
  return data as Building;
}

export async function uploadImageFile(
  file: File,
  folder = '/runmypg/logos'
): Promise<{ url: string; fileId: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);
  formData.append('fileName', file.name);

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Failed to upload image to ImageKit');
  }

  return (await res.json()) as { url: string; fileId: string };
}

export async function addRoomWithBeds(buildingId: string, name: string, bedCount: number) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('rpc_add_room_with_beds', {
    p_building_id: buildingId,
    p_name: name.trim(),
    p_bed_count: bedCount,
  });
  if (error) throw error;
  return data as string;
}

export async function fetchOccupancy(buildingId: string): Promise<OccupancyCell[]> {
  const supabase = getSupabase();
  const [{ data: rooms, error: roomErr }, { data: beds, error: bedErr }, { data: tenants, error: tenErr }] =
    await Promise.all([
      supabase.from('pg_rooms').select('id, name, sort_order, building_id').eq('building_id', buildingId).order('sort_order'),
      supabase.from('pg_beds').select('id, room_id, label, status, building_id').eq('building_id', buildingId),
      supabase
        .from('tenants')
        .select('id, full_name, monthly_rent, bed_id, move_out_on')
        .eq('building_id', buildingId)
        .eq('status', 'active'),
    ]);
  let activeTenants: (Pick<Tenant, 'id' | 'full_name' | 'monthly_rent' | 'bed_id'> & { move_out_on?: string | null })[] | null = tenants;
  let activeTenantError = tenErr;
  if (tenErr?.code === '42703' && tenErr.message.includes('move_out_on')) {
    const fallback = await supabase.from('tenants')
      .select('id, full_name, monthly_rent, bed_id')
      .eq('building_id', buildingId)
      .eq('status', 'active');
    activeTenants = fallback.data;
    activeTenantError = fallback.error;
  }
  if (roomErr) throw roomErr;
  if (bedErr) throw bedErr;
  if (activeTenantError) throw activeTenantError;

  const roomMap = new Map((rooms as Room[]).map((r) => [r.id, r]));
  const tenantByBed = new Map(
    ((activeTenants ?? []) as Pick<Tenant, 'id' | 'full_name' | 'monthly_rent' | 'bed_id' | 'move_out_on'>[]).map((t) => [t.bed_id, t]),
  );

  return (beds as Bed[])
    .map((bed) => {
      const room = roomMap.get(bed.room_id);
      const tenant = tenantByBed.get(bed.id);
      return {
        ...bed,
        room_name: room?.name ?? 'Room',
        tenant: tenant
          ? {
              id: tenant.id,
              full_name: tenant.full_name,
              monthly_rent: tenant.monthly_rent,
              move_out_on: tenant.move_out_on ?? null,
            }
          : null,
      };
    })
    .sort((a, b) => {
      const ra = roomMap.get(a.room_id)?.sort_order ?? 0;
      const rb = roomMap.get(b.room_id)?.sort_order ?? 0;
      if (ra !== rb) return ra - rb;
      return a.label.localeCompare(b.label);
    });
}

export async function fetchDashboard(buildingId: string) {
  const supabase = getSupabase();
  const period = todayIST().slice(0, 8) + '01';
  const [occupancy, invoicesRes, depositsRes, tenantsRes] = await Promise.all([
    fetchOccupancy(buildingId),
    supabase
      .from('monthly_invoices')
      .select('id, tenant_id, amount, amount_paid, status, billing_period')
      .eq('building_id', buildingId)
      .eq('billing_period', period),
    supabase
      .from('security_deposits')
      .select('id, tenant_id, amount, status')
      .eq('building_id', buildingId),
    supabase.from('tenants').select('id, full_name').eq('building_id', buildingId),
  ]);

  if (invoicesRes.error) throw invoicesRes.error;
  if (depositsRes.error) throw depositsRes.error;

  const invoices = invoicesRes.data as MonthlyInvoice[];
  const deposits = depositsRes.data as SecurityDeposit[];
  const tenantMap = new Map((tenantsRes.data ?? []).map((t: { id: string; full_name: string }) => [t.id, t.full_name]));

  const occupied = occupancy.filter((b) => b.status === 'occupied').length;
  const empty = occupancy.filter((b) => b.status === 'empty').length;
  // Part payments count as collected; only the balance is pending.
  const collected = invoices.reduce((sum, i) => sum + amountPaidOf(i), 0);
  const pendingList = invoices.filter((i) => i.status === 'pending');
  const pending = pendingList.reduce((sum, i) => sum + balanceOf(i), 0);
  const refundDue = deposits.filter((d) => d.status === 'refund_due');
  const refundDueAmount = refundDue.reduce((sum, d) => sum + Number(d.amount), 0);

  const pendingInvoices = pendingList.map((inv) => ({
    id: inv.id,
    tenantName: tenantMap.get(inv.tenant_id) ?? 'Tenant',
    amount: balanceOf(inv),
  }));

  const leavingSoon = occupancy
    .filter((b) => b.tenant?.move_out_on)
    .map((b) => ({ tenantId: b.tenant!.id, name: b.tenant!.full_name, bed: `${b.room_name} · ${b.label}`, date: b.tenant!.move_out_on! }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    occupancy,
    occupied,
    empty,
    collected,
    invoiceCount: invoices.length,
    pending,
    pendingCount: pendingList.length,
    pendingInvoices,
    refundDueAmount,
    refundDueCount: refundDue.length,
    leavingSoon,
    period,
  };
}

export async function addTenant(input: {
  bedId: string;
  fullName: string;
  phone: string;
  monthlyRent: number;
  securityAmount: number;
  joinDate: string;
}) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('rpc_add_tenant', {
    p_bed_id: input.bedId,
    p_full_name: input.fullName,
    p_phone: input.phone,
    p_monthly_rent: input.monthlyRent,
    p_security_amount: input.securityAmount,
    p_join_date: input.joinDate,
  });
  if (error) throw error;
  return data as string;
}

export async function fetchTenantDetail(tenantId: string) {
  const supabase = getSupabase();
  const [{ data: tenant, error: tErr }, { data: deposit, error: dErr }, { data: invoices, error: iErr }] =
    await Promise.all([
      supabase.from('tenants').select('*').eq('id', tenantId).single(),
      supabase.from('security_deposits').select('*').eq('tenant_id', tenantId).maybeSingle(),
      supabase
        .from('monthly_invoices')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('billing_period', { ascending: false }),
    ]);
  if (tErr) throw tErr;
  if (dErr) throw dErr;
  if (iErr) throw iErr;

  const t = tenant as Tenant;
  const { data: bed, error: bErr } = await supabase
    .from('pg_beds')
    .select('id, label, room_id')
    .eq('id', t.bed_id)
    .single();
  if (bErr) throw bErr;
  const bedRow = bed as Bed | null;
  let roomName = 'Room';
  if (bedRow) {
    const { data: roomRow } = await supabase.from('pg_rooms').select('name').eq('id', bedRow.room_id).single();
    roomName = (roomRow as Pick<Room, 'name'> | null)?.name ?? 'Room';
  }

  return {
    tenant: t,
    deposit: (deposit as SecurityDeposit | null) ?? null,
    invoices: (invoices as MonthlyInvoice[]) ?? [],
    bedLabel: bedRow ? `${roomName} · Bed ${bedRow.label}` : roomName,
  };
}

export async function vacateTenant(tenantId: string) {
  const supabase = getSupabase();
  const { error } = await supabase.rpc('rpc_vacate_tenant', { p_tenant_id: tenantId });
  if (error) throw error;
}

export async function markInvoicePaid(invoiceId: string, mode: 'upi' | 'bank' | 'cash') {
  const supabase = getSupabase();
  const { error } = await supabase.rpc('rpc_mark_invoice_paid', {
    p_invoice_id: invoiceId,
    p_payment_mode: mode,
  });
  if (error) throw error;
}

/** Settle a refund-due deposit with itemised deductions; refund = deposit − deductions. */
export async function settleSecurityDeposit(input: {
  depositId: string;
  deductions: DepositDeduction[];
  refundMode: PaymentMode | null;
  note: string | null;
}) {
  const { data, error } = await getSupabase().rpc('rpc_settle_security_deposit', {
    p_deposit_id: input.depositId,
    p_deductions: input.deductions,
    p_refund_mode: input.refundMode,
    p_note: input.note,
  });
  if (error) throw error;
  return data as unknown as SecurityDeposit;
}

export async function markSecurityRefunded(depositId: string) {
  const supabase = getSupabase();
  const { error } = await supabase.rpc('rpc_mark_security_refunded', { p_deposit_id: depositId });
  if (error) throw error;
}

export async function generateInvoices(buildingId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('rpc_generate_invoices', { p_building_id: buildingId });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function maybeGenerateInvoices(buildingId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase.rpc('rpc_maybe_generate_invoices', {
    p_building_id: buildingId,
  });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function fetchInvoices(buildingId: string, period: string) {
  const supabase = getSupabase();
  const [{ data: invoices, error }, { data: tenants, error: tErr }] = await Promise.all([
    supabase
      .from('monthly_invoices')
      .select('*')
      .eq('building_id', buildingId)
      .eq('billing_period', period)
      .order('created_at', { ascending: false }),
    supabase.from('tenants').select('id, full_name, phone, bed_id').eq('building_id', buildingId),
  ]);
  if (error) throw error;
  if (tErr) throw tErr;
  const map = new Map((tenants as Pick<Tenant, 'id' | 'full_name' | 'phone' | 'bed_id'>[]).map((t) => [t.id, t]));
  return ((invoices as MonthlyInvoice[]) ?? []).map((inv) => ({
    ...inv,
    tenant: map.get(inv.tenant_id) ?? null,
  }));
}

export async function fetchTenantDirectory(buildingId: string) {
  const supabase = getSupabase();
  const [{ data: tenants, error }, { data: beds, error: bedErr }, { data: rooms, error: roomErr }] = await Promise.all([
    supabase.from('tenants').select('*').eq('building_id', buildingId).order('created_at', { ascending: false }),
    supabase.from('pg_beds').select('id, label, room_id').eq('building_id', buildingId),
    supabase.from('pg_rooms').select('id, name').eq('building_id', buildingId),
  ]);
  if (error) throw error;
  if (bedErr) throw bedErr;
  if (roomErr) throw roomErr;

  const roomMap = new Map((rooms ?? []).map((room) => [room.id, room.name]));
  const bedMap = new Map((beds ?? []).map((bed) => [bed.id, `${roomMap.get(bed.room_id) ?? 'Room'} · Bed ${bed.label}`]));
  return ((tenants as Tenant[]) ?? []).map((tenant) => ({
    ...tenant,
    bedLabel: bedMap.get(tenant.bed_id) ?? 'Unassigned',
  }));
}

export async function fetchReports(buildingId: string) {
  const supabase = getSupabase();
  const [{ data: invoices, error }, { data: tenants, error: tenantErr }, occupancy] = await Promise.all([
    supabase.from('monthly_invoices').select('*').eq('building_id', buildingId).order('billing_period', { ascending: true }),
    supabase.from('tenants').select('id, full_name, phone, monthly_rent, status, join_date, vacated_at').eq('building_id', buildingId),
    fetchOccupancy(buildingId),
  ]);
  if (error) throw error;
  if (tenantErr) throw tenantErr;

  const rows = (invoices as MonthlyInvoice[]) ?? [];
  const monthMap = new Map<string, { billed: number; collected: number; pending: number }>();
  for (const invoice of rows) {
    const period = invoice.billing_period.slice(0, 7);
    const month = monthMap.get(period) ?? { billed: 0, collected: 0, pending: 0 };
    month.billed += Number(invoice.amount);
    month.collected += amountPaidOf(invoice);
    month.pending += balanceOf(invoice);
    monthMap.set(period, month);
  }

  const months = Array.from(monthMap.entries())
    .map(([period, totals]) => ({ period, ...totals }))
    .slice(-6);
  const collected = rows.reduce((sum, row) => sum + amountPaidOf(row), 0);
  const pending = rows.reduce((sum, row) => sum + balanceOf(row), 0);
  const totalBeds = occupancy.length;
  const occupiedBeds = occupancy.filter((bed) => bed.status === 'occupied').length;

  return {
    months,
    invoices: rows,
    tenants: (tenants ?? []) as Pick<Tenant, 'id' | 'full_name' | 'phone' | 'monthly_rent' | 'status' | 'join_date' | 'vacated_at'>[],
    occupancy,
    collected,
    pending,
    billed: collected + pending,
    activeTenants: (tenants ?? []).filter((tenant) => tenant.status === 'active').length,
    totalBeds,
    occupiedBeds,
    occupancyRate: totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
  };
}

async function currentOwnerId() {
  const { data, error } = await getSupabase().auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error('Not authenticated');
  return data.user.id;
}

export async function fetchTickets(buildingId: string) {
  const { data, error } = await getSupabase().from('support_tickets').select('*').eq('building_id', buildingId).order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as SupportTicket[];
}

export async function createTicket(input: { buildingId: string; title: string; description: string; category: SupportTicket['category']; priority: SupportTicket['priority'] }) {
  const ownerId = await currentOwnerId();
  const { data, error } = await getSupabase().from('support_tickets').insert({ owner_id: ownerId, building_id: input.buildingId, title: input.title.trim(), description: input.description.trim(), category: input.category, priority: input.priority }).select('*').single();
  if (error) throw error;
  return data as SupportTicket;
}

export async function updateTicketStatus(id: string, status: SupportTicket['status']) {
  const { error } = await getSupabase().from('support_tickets').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export async function fetchGuestStays(buildingId: string) {
  const supabase = getSupabase();
  const [{ data, error }, { data: beds }, { data: rooms }] = await Promise.all([
    supabase.from('guest_stays').select('*').eq('building_id', buildingId).order('check_in', { ascending: true }),
    supabase.from('pg_beds').select('id,label,room_id').eq('building_id', buildingId),
    supabase.from('pg_rooms').select('id,name').eq('building_id', buildingId),
  ]);
  if (error) throw error;
  const roomMap = new Map((rooms ?? []).map((room) => [room.id, room.name]));
  const bedMap = new Map((beds ?? []).map((bed) => [bed.id, `${roomMap.get(bed.room_id) ?? 'Room'} · Bed ${bed.label}`]));
  return ((data ?? []) as GuestStay[]).map((stay) => ({ ...stay, bedLabel: bedMap.get(stay.bed_id) ?? 'Bed' }));
}

export async function createGuestStay(input: Omit<GuestStay, 'id' | 'owner_id' | 'status' | 'created_at' | 'updated_at'>) {
  const ownerId = await currentOwnerId();
  const supabase = getSupabase();
  const { data: conflicts, error: conflictError } = await supabase.from('guest_stays').select('id').eq('bed_id', input.bed_id).neq('status', 'cancelled').lt('check_in', input.check_out).gt('check_out', input.check_in);
  if (conflictError) throw conflictError;
  if (conflicts?.length) throw new Error('This bed already has a booking for those dates.');
  const { data, error } = await supabase.from('guest_stays').insert({ ...input, owner_id: ownerId, status: 'booked' }).select('*').single();
  if (error) throw error;
  return data as GuestStay;
}

export async function updateGuestStatus(id: string, status: GuestStay['status']) {
  const { error } = await getSupabase().from('guest_stays').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
  if (error) throw error;
}

export async function addInvoiceCharge(invoiceId: string, label: string, amount: number) {
  const { error } = await getSupabase().rpc('rpc_add_invoice_charge', { p_invoice_id: invoiceId, p_label: label, p_amount: amount });
  if (error) throw error;
}

export async function fetchRefundDue(buildingId: string) {
  const supabase = getSupabase();
  const { data: deposits, error } = await supabase
    .from('security_deposits')
    .select('*')
    .eq('building_id', buildingId)
    .eq('status', 'refund_due');
  if (error) throw error;
  const ids = (deposits as SecurityDeposit[]).map((d) => d.tenant_id);
  if (ids.length === 0) return [] as Array<SecurityDeposit & { tenant_name: string }>;
  const { data: tenants, error: tErr } = await supabase.from('tenants').select('id, full_name').in('id', ids);
  if (tErr) throw tErr;
  const map = new Map((tenants as Pick<Tenant, 'id' | 'full_name'>[]).map((t) => [t.id, t.full_name]));
  return (deposits as SecurityDeposit[]).map((d) => ({
    ...d,
    tenant_name: map.get(d.tenant_id) ?? 'Tenant',
  }));
}

/* ------------------------------------------------------------------------ */
/* Expenses (owner only)                                                     */
/* ------------------------------------------------------------------------ */

export async function fetchExpenses(buildingId: string, from: string, to: string) {
  const { data, error } = await getSupabase()
    .from('expenses')
    .select('*')
    .eq('building_id', buildingId)
    .gte('spent_on', from)
    .lte('spent_on', to)
    .order('spent_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Expense[];
}

export async function addExpense(input: {
  buildingId: string;
  category: ExpenseCategory;
  amount: number;
  spentOn: string;
  note?: string;
}) {
  const ownerId = await currentOwnerId();
  const { data, error } = await getSupabase()
    .from('expenses')
    .insert({
      owner_id: ownerId,
      building_id: input.buildingId,
      category: input.category,
      amount: input.amount,
      spent_on: input.spentOn,
      note: (input.note ?? '').trim().slice(0, 200),
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Expense;
}

export async function deleteExpense(id: string) {
  const { error } = await getSupabase().from('expenses').delete().eq('id', id);
  if (error) throw error;
}

/** Income vs expenses for the last `months` months (oldest first), current month included. */
export async function fetchProfit(buildingId: string, months = 6) {
  const thisMonth = `${todayIST().slice(0, 7)}-01`;
  const from = addMonths(thisMonth, -(months - 1));
  const supabase = getSupabase();
  const [inv, exp] = await Promise.all([
    supabase
      .from('monthly_invoices')
      .select('billing_period, amount, amount_paid, status')
      .eq('building_id', buildingId)
      .gte('billing_period', from),
    supabase.from('expenses').select('spent_on, amount, category').eq('building_id', buildingId).gte('spent_on', from),
  ]);
  if (inv.error) throw inv.error;
  if (exp.error) throw exp.error;
  const rows = monthlyProfit(
    (inv.data ?? []) as Pick<MonthlyInvoice, 'billing_period' | 'amount' | 'status' | 'amount_paid'>[],
    (exp.data ?? []) as Pick<Expense, 'spent_on' | 'amount' | 'category'>[],
  );
  // Always return every month in range, even empty ones.
  const byMonth = new Map(rows.map((r) => [r.month, r]));
  return Array.from({ length: months }, (_, i) => {
    const month = addMonths(from, i).slice(0, 7);
    return byMonth.get(month) ?? { month, collected: 0, pending: 0, expenses: 0, profit: 0, byCategory: {} };
  });
}

/* ------------------------------------------------------------------------ */
/* Caretakers                                                                */
/* ------------------------------------------------------------------------ */

export async function fetchStaff(buildingId: string) {
  const { data, error } = await getSupabase()
    .from('building_staff')
    .select('*')
    .eq('building_id', buildingId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as BuildingStaff[];
}

export async function inviteCaretaker(input: { buildingId: string; email: string; fullName: string; phone?: string }) {
  const phone = input.phone?.replace(/\D/g, '') || null;
  if (phone && !/^[6-9]\d{9}$/.test(phone)) {
    throw new Error('Enter a 10-digit mobile starting with 6–9 or leave it empty.');
  }
  const ownerId = await currentOwnerId();
  const { data, error } = await getSupabase()
    .from('building_staff')
    .insert({
      owner_id: ownerId,
      building_id: input.buildingId,
      email: input.email.trim().toLowerCase(),
      full_name: input.fullName.trim(),
      phone,
      role: 'caretaker',
    })
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') throw new Error('This email already has access to this PG.');
    throw error;
  }
  return data as BuildingStaff;
}

export async function removeCaretaker(id: string) {
  const { error } = await getSupabase().from('building_staff').delete().eq('id', id);
  if (error) throw error;
}

/* ------------------------------------------------------------------------ */
/* Late fees                                                                 */
/* ------------------------------------------------------------------------ */

export async function updateLateFeeRules(buildingId: string, rules: LateFeeRules) {
  // Turning off keeps the saved numbers, so switching back on is one tap.
  const patch = rules.enabled
    ? {
        late_fee_enabled: true,
        late_fee_grace_days: rules.graceDays,
        late_fee_type: rules.type,
        late_fee_amount: rules.amount,
        late_fee_cap: rules.type === 'per_day' ? rules.cap : null,
      }
    : { late_fee_enabled: false };
  const { data, error } = await getSupabase()
    .from('pg_buildings')
    .update(patch)
    .eq('id', buildingId)
    .select('*')
    .single();
  if (error) throw error;
  return data as Building;
}

export async function applyLateFees(buildingId: string) {
  const { data, error } = await getSupabase().rpc('rpc_apply_late_fees', { p_building_id: buildingId });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function waiveLateFee(invoiceId: string) {
  const { error } = await getSupabase().rpc('rpc_waive_late_fee', { p_invoice_id: invoiceId });
  if (error) throw error;
}

/** Extra charges (electricity, late fee …) on the given bills, grouped by bill. */
export async function fetchInvoiceCharges(invoiceIds: string[]) {
  const map = new Map<string, InvoiceCharge[]>();
  if (invoiceIds.length === 0) return map;
  const { data, error } = await getSupabase()
    .from('invoice_charges')
    .select('*')
    .in('invoice_id', invoiceIds)
    .order('created_at', { ascending: true });
  // Charges are extra detail: a missing table/column must not hide the bills.
  if (error) return map;
  for (const c of (data ?? []) as InvoiceCharge[]) {
    const list = map.get(c.invoice_id) ?? [];
    list.push(c);
    map.set(c.invoice_id, list);
  }
  return map;
}

/** Unpaid bills from months before `period`. */
export async function fetchOlderUnpaid(buildingId: string, period: string) {
  const supabase = getSupabase();
  const [{ data: invoices, error }, { data: tenants, error: tErr }] = await Promise.all([
    supabase
      .from('monthly_invoices')
      .select('*')
      .eq('building_id', buildingId)
      .eq('status', 'pending')
      .lt('billing_period', period)
      .order('billing_period')
      .order('created_at', { ascending: false }),
    supabase.from('tenants').select('id, full_name, phone, bed_id').eq('building_id', buildingId),
  ]);
  if (error) throw error;
  if (tErr) throw tErr;
  const map = new Map((tenants as Pick<Tenant, 'id' | 'full_name' | 'phone' | 'bed_id'>[]).map((t) => [t.id, t]));
  return ((invoices as MonthlyInvoice[]) ?? []).map((inv) => ({ ...inv, tenant: map.get(inv.tenant_id) ?? null }));
}

/* ── Payments & receipts ── */

/** Record full or part payment on a bill. Returns the payment id (for its receipt). */
export async function recordPayment(input: {
  invoiceId: string;
  amount: number;
  mode: PaymentMode;
  paidOn?: string;
  note?: string;
}) {
  const { data, error } = await getSupabase().rpc('rpc_record_payment', {
    p_invoice_id: input.invoiceId,
    p_amount: input.amount,
    p_payment_mode: input.mode,
    p_paid_on: input.paidOn ?? null,
    p_note: input.note ?? '',
  });
  if (error) throw error;
  return data as string;
}

/** Payments on the given bills, grouped by bill (oldest first). */
export async function fetchInvoicePayments(invoiceIds: string[]) {
  const map = new Map<string, InvoicePayment[]>();
  if (invoiceIds.length === 0) return map;
  const { data, error } = await getSupabase()
    .from('invoice_payments')
    .select('*')
    .in('invoice_id', invoiceIds)
    .order('created_at', { ascending: true });
  // Before the migration runs the table is missing: bills must still load.
  if (error) return map;
  for (const p of (data ?? []) as InvoicePayment[]) {
    const list = map.get(p.invoice_id) ?? [];
    list.push(p);
    map.set(p.invoice_id, list);
  }
  return map;
}

export async function fetchTenantPayments(tenantId: string) {
  const { data, error } = await getSupabase()
    .from('invoice_payments')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false });
  if (error) return [] as InvoicePayment[];
  return (data ?? []) as InvoicePayment[];
}

/** Everything a printable receipt needs. */
export async function fetchReceipt(paymentId: string) {
  const supabase = getSupabase();
  const { data: payment, error } = await supabase.from('invoice_payments').select('*').eq('id', paymentId).single();
  if (error) throw error;
  const p = payment as InvoicePayment;
  const [invRes, tenantRes, buildingRes, earlierRes] = await Promise.all([
    supabase.from('monthly_invoices').select('*').eq('id', p.invoice_id).single(),
    supabase.from('tenants').select('id, full_name, phone, bed_id').eq('id', p.tenant_id).single(),
    supabase.from('pg_buildings').select('*').eq('id', p.building_id).single(),
    supabase
      .from('invoice_payments')
      .select('amount, created_at')
      .eq('invoice_id', p.invoice_id)
      .lte('created_at', p.created_at),
  ]);
  if (invRes.error) throw invRes.error;
  if (tenantRes.error) throw tenantRes.error;
  if (buildingRes.error) throw buildingRes.error;
  const tenant = tenantRes.data as Pick<Tenant, 'id' | 'full_name' | 'phone' | 'bed_id'>;
  let bedLabel = '';
  const { data: bed } = await supabase.from('pg_beds').select('label, room_id').eq('id', tenant.bed_id).maybeSingle();
  if (bed) {
    const { data: room } = await supabase.from('pg_rooms').select('name').eq('id', (bed as Bed).room_id).maybeSingle();
    bedLabel = `${(room as Pick<Room, 'name'> | null)?.name ?? 'Room'} · Bed ${(bed as Bed).label}`;
  }
  const paidToDate = ((earlierRes.data ?? []) as { amount: number }[]).reduce((sum, x) => sum + Number(x.amount), 0);
  return {
    payment: p,
    invoice: invRes.data as MonthlyInvoice,
    tenant,
    building: buildingRes.data as Building,
    bedLabel,
    paidToDate,
  };
}

/* ── Bed transfer & move-out notice ── */

export async function transferTenant(tenantId: string, newBedId: string, newRent?: number | null) {
  const { error } = await getSupabase().rpc('rpc_transfer_tenant', {
    p_tenant_id: tenantId,
    p_new_bed_id: newBedId,
    p_new_rent: newRent ?? null,
  });
  if (error) throw error;
}

export async function setMoveOut(tenantId: string, date: string | null) {
  const { error } = await getSupabase().rpc('rpc_set_move_out', { p_tenant_id: tenantId, p_date: date });
  if (error) throw error;
}

export async function fetchBedMoves(tenantId: string) {
  const { data, error } = await getSupabase()
    .from('tenant_bed_moves')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('moved_at', { ascending: false });
  if (error) return [] as TenantBedMove[];
  return (data ?? []) as TenantBedMove[];
}

/* ------------------------------------------------------------------------- */
/* Enquiries (owner + caretaker) — same tables and rules on web and Android  */
/* ------------------------------------------------------------------------- */

export type EnquiryInput = {
  fullName: string;
  phone: string;
  source: EnquirySource;
  budget?: number | null;
  sharing?: number | null;
  moveInOn?: string | null;
  visitOn?: string | null;
  followUpOn?: string | null;
  note?: string;
};

export async function fetchEnquiries(buildingId: string) {
  const { data, error } = await getSupabase()
    .from('enquiries')
    .select('*')
    .eq('building_id', buildingId)
    .order('created_at', { ascending: false })
    .limit(300);
  if (error) throw error;
  return (data ?? []) as Enquiry[];
}

export async function addEnquiry(buildingId: string, input: EnquiryInput) {
  const visitOn = input.visitOn || null;
  const { data, error } = await getSupabase()
    .from('enquiries')
    .insert({
      building_id: buildingId,
      full_name: input.fullName.trim(),
      phone: input.phone,
      source: input.source,
      budget: input.budget || null,
      sharing: input.sharing || null,
      move_in_on: input.moveInOn || null,
      visit_on: visitOn,
      follow_up_on: input.followUpOn || null,
      status: visitOn ? 'visit_booked' : 'new',
      note: (input.note ?? '').trim(),
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as Enquiry;
}

export async function updateEnquiry(
  id: string,
  patch: Partial<Pick<Enquiry, 'status' | 'visit_on' | 'follow_up_on' | 'note' | 'converted_tenant_id'>>,
) {
  const { error } = await getSupabase().from('enquiries').update(patch).eq('id', id);
  if (error) throw error;
}

export async function deleteEnquiry(id: string) {
  const { error } = await getSupabase().from('enquiries').delete().eq('id', id);
  if (error) throw error;
}

/* ------------------------------------------------------------------------- */
/* Tenant documents — private bucket, shown only through short-lived links   */
/* ------------------------------------------------------------------------- */

export async function fetchTenantDocuments(tenantId: string) {
  const { data, error } = await getSupabase()
    .from('tenant_documents')
    .select('*')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false });
  // Before the migration is applied the table is missing: show an empty checklist.
  if (error) return [] as TenantDocument[];
  return (data ?? []) as TenantDocument[];
}

export async function uploadTenantDocument(input: {
  buildingId: string;
  tenantId: string;
  kind: DocKind | 'other';
  body: Blob | ArrayBuffer;
  mime: string;
  size: number;
  fileName: string;
}) {
  if (!(DOC_MIME_TYPES as readonly string[]).includes(input.mime)) {
    throw new Error('Only photos (JPG, PNG, WebP) or PDF files can be attached.');
  }
  if (input.size > MAX_DOC_BYTES) throw new Error('File must be under 5 MB.');
  const path = docStoragePath(input.buildingId, input.tenantId, input.kind, input.mime);
  const up = await getSupabase().storage
    .from(TENANT_DOCS_BUCKET)
    .upload(path, input.body, { contentType: input.mime, upsert: false });
  if (up.error) throw up.error;
  const { data, error } = await getSupabase()
    .from('tenant_documents')
    .insert({
      building_id: input.buildingId,
      tenant_id: input.tenantId,
      kind: input.kind,
      storage_path: path,
      file_name: input.fileName.slice(0, 120),
      mime_type: input.mime,
      size_bytes: input.size,
    })
    .select('*')
    .single();
  if (error) {
    await getSupabase().storage.from(TENANT_DOCS_BUCKET).remove([path]);
    throw error;
  }
  return data as TenantDocument;
}

/** A link that works for 5 minutes. */
export async function tenantDocumentUrl(path: string) {
  const { data, error } = await getSupabase().storage.from(TENANT_DOCS_BUCKET).createSignedUrl(path, 300);
  if (error) throw error;
  return data.signedUrl;
}

export async function deleteTenantDocument(doc: Pick<TenantDocument, 'id' | 'storage_path'>) {
  const { error } = await getSupabase().from('tenant_documents').delete().eq('id', doc.id);
  if (error) throw error;
  await getSupabase().storage.from(TENANT_DOCS_BUCKET).remove([doc.storage_path]);
}

export async function setTenantDoc(tenantId: string, kind: DocKind, done: boolean) {
  const { data, error } = await getSupabase().rpc('rpc_set_tenant_doc', { p_tenant_id: tenantId, p_kind: kind, p_done: done });
  if (error) throw error;
  return (data ?? []) as DocKind[];
}

/* ------------------------------------------------------------------------- */
/* Staff & salaries (owner only). A salary is a 'salary' expense.            */
/* ------------------------------------------------------------------------- */

export type StaffMemberInput = {
  fullName: string;
  role: StaffRole;
  phone?: string;
  monthlySalary: number;
  payDay: number;
};

export async function fetchStaffMembers(buildingId: string) {
  const { data, error } = await getSupabase()
    .from('staff_members')
    .select('*')
    .eq('building_id', buildingId)
    .order('active', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as StaffMember[];
}

export async function saveStaffMember(buildingId: string, input: StaffMemberInput, id?: string) {
  const row = {
    building_id: buildingId,
    full_name: input.fullName.trim(),
    role: input.role,
    phone: input.phone?.trim() ? input.phone.trim() : null,
    monthly_salary: input.monthlySalary,
    pay_day: input.payDay,
  };
  const { error } = id
    ? await getSupabase().from('staff_members').update(row).eq('id', id)
    : await getSupabase().from('staff_members').insert(row);
  if (error) throw error;
}

export async function setStaffMemberActive(id: string, active: boolean) {
  const { error } = await getSupabase().from('staff_members').update({ active }).eq('id', id);
  if (error) throw error;
}

export async function deleteStaffMember(id: string) {
  const { error } = await getSupabase().from('staff_members').delete().eq('id', id);
  if (error) throw error;
}

/** Salary expenses paid for `month` (YYYY-MM-01), keyed by staff member. */
export async function fetchSalaryPayments(buildingId: string, month: string) {
  const { data, error } = await getSupabase()
    .from('expenses')
    .select('*')
    .eq('building_id', buildingId)
    .eq('salary_month', month)
    .not('staff_member_id', 'is', null);
  if (error) throw error;
  return new Map(((data ?? []) as Expense[]).map((e) => [e.staff_member_id as string, e]));
}

export async function paySalary(input: { staffId: string; month: string; amount: number; paidOn: string }) {
  const { data, error } = await getSupabase().rpc('rpc_pay_salary', {
    p_staff_id: input.staffId,
    p_month: input.month,
    p_amount: input.amount,
    p_paid_on: input.paidOn,
  });
  if (error) throw error;
  return data as string;
}

/** The signed-in owner's own profile: phone and whether they already asked for setup help. */
export async function fetchMySetupHelp(): Promise<{ phone: string | null; requestedAt: string | null }> {
  const supabase = getSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { phone: null, requestedAt: null };
  const { data, error } = await supabase
    .from('owner_profiles')
    .select('phone, setup_help_requested_at')
    .eq('id', auth.user.id)
    .maybeSingle();
  if (error) {
    // Before the setup-help migration the column does not exist; the phone alone still helps.
    const fallback = await supabase.from('owner_profiles').select('phone').eq('id', auth.user.id).maybeSingle();
    return { phone: (fallback.data?.phone as string | null) ?? null, requestedAt: null };
  }
  return { phone: (data?.phone as string | null) ?? null, requestedAt: (data?.setup_help_requested_at as string | null) ?? null };
}

/** Save the owner's WhatsApp number and flag them for a "we'll add your tenants" call. */
export async function requestSetupHelp(phone: string) {
  const { error } = await getSupabase().rpc('rpc_request_setup_help', { p_phone: phone });
  if (error) throw error;
}

export async function renameRoom(roomId: string, name: string) {
  const { error } = await getSupabase().rpc('rpc_rename_room', { p_room_id: roomId, p_name: name });
  if (error) throw error;
}

/** Add beds, or remove free ones. Returns the room's bed count afterwards. */
export async function setRoomBeds(roomId: string, bedCount: number): Promise<number> {
  const { data, error } = await getSupabase().rpc('rpc_set_room_beds', { p_room_id: roomId, p_bed_count: bedCount });
  if (error) throw error;
  return Number(data);
}

export async function deleteRoom(roomId: string) {
  const { error } = await getSupabase().rpc('rpc_delete_room', { p_room_id: roomId });
  if (error) throw error;
}
