import { supabase } from '@/lib/supabase';
import { todayIST } from '@/lib/format';
import { addMonths, monthlyProfit, type LateFeeRules } from '@nexpg/shared/operations';
import type {
  Bed,
  Building,
  BuildingStaff,
  Expense,
  ExpenseCategory,
  InvoiceCharge,
  MonthlyInvoice,
  OccupancyCell,
  Room,
  SecurityDeposit,
  SupportTicket,
  GuestStay,
  Tenant,
} from '@/types/database';

export async function fetchBuildings() {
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
  const { error } = await supabase
    .from('pg_buildings')
    .update({ billing_date: billingDate })
    .eq('id', buildingId);
  if (error) throw error;
}

export async function addRoomWithBeds(buildingId: string, name: string, bedCount: number) {
  const { data, error } = await supabase.rpc('rpc_add_room_with_beds', {
    p_building_id: buildingId,
    p_name: name.trim(),
    p_bed_count: bedCount,
  });
  if (error) throw error;
  return data as string;
}

export async function fetchOccupancy(buildingId: string): Promise<OccupancyCell[]> {
  const [{ data: rooms, error: roomErr }, { data: beds, error: bedErr }, { data: tenants, error: tenErr }] =
    await Promise.all([
      supabase.from('pg_rooms').select('*').eq('building_id', buildingId).order('sort_order'),
      supabase.from('pg_beds').select('*').eq('building_id', buildingId),
      supabase
        .from('tenants')
        .select('id, full_name, monthly_rent, bed_id')
        .eq('building_id', buildingId)
        .eq('status', 'active'),
    ]);
  if (roomErr) throw roomErr;
  if (bedErr) throw bedErr;
  if (tenErr) throw tenErr;

  const roomMap = new Map((rooms as Room[]).map((r) => [r.id, r]));
  const tenantByBed = new Map(
    (tenants as Pick<Tenant, 'id' | 'full_name' | 'monthly_rent' | 'bed_id'>[]).map((t) => [t.bed_id, t]),
  );

  return (beds as Bed[])
    .map((bed) => {
      const room = roomMap.get(bed.room_id);
      const tenant = tenantByBed.get(bed.id);
      return {
        ...bed,
        room_name: room?.name ?? 'Room',
        tenant: tenant
          ? { id: tenant.id, full_name: tenant.full_name, monthly_rent: tenant.monthly_rent }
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
  const period = todayIST().slice(0, 8) + '01';
  const [occupancy, invoicesRes, depositsRes] = await Promise.all([
    fetchOccupancy(buildingId),
    supabase
      .from('monthly_invoices')
      .select('*')
      .eq('building_id', buildingId)
      .eq('billing_period', period),
    supabase.from('security_deposits').select('*').eq('building_id', buildingId),
  ]);

  if (invoicesRes.error) throw invoicesRes.error;
  if (depositsRes.error) throw depositsRes.error;

  const invoices = invoicesRes.data as MonthlyInvoice[];
  const deposits = depositsRes.data as SecurityDeposit[];

  const occupied = occupancy.filter((b) => b.status === 'occupied').length;
  const empty = occupancy.filter((b) => b.status === 'empty').length;
  const collected = invoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + Number(i.amount), 0);
  const pendingList = invoices.filter((i) => i.status === 'pending');
  const pending = pendingList.reduce((sum, i) => sum + Number(i.amount), 0);
  const refundDue = deposits.filter((d) => d.status === 'refund_due');
  const refundDueAmount = refundDue.reduce((sum, d) => sum + Number(d.amount), 0);

  return {
    occupancy,
    occupied,
    empty,
    collected,
    pending,
    pendingCount: pendingList.length,
    refundDueAmount,
    refundDueCount: refundDue.length,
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
  const { data: bed } = await supabase.from('pg_beds').select('*').eq('id', t.bed_id).single();
  const bedRow = bed as Bed | null;
  let roomName = 'Room';
  if (bedRow) {
    const { data: roomRow } = await supabase
      .from('pg_rooms')
      .select('name')
      .eq('id', bedRow.room_id)
      .single();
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
  const { error } = await supabase.rpc('rpc_vacate_tenant', { p_tenant_id: tenantId });
  if (error) throw error;
}

export async function markInvoicePaid(invoiceId: string, mode: 'upi' | 'bank' | 'cash') {
  const { error } = await supabase.rpc('rpc_mark_invoice_paid', {
    p_invoice_id: invoiceId,
    p_payment_mode: mode,
  });
  if (error) throw error;
}

export async function markSecurityRefunded(depositId: string) {
  const { error } = await supabase.rpc('rpc_mark_security_refunded', { p_deposit_id: depositId });
  if (error) throw error;
}

export async function generateInvoices(buildingId: string) {
  const { data, error } = await supabase.rpc('rpc_generate_invoices', { p_building_id: buildingId });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function maybeGenerateInvoices(buildingId: string) {
  const { data, error } = await supabase.rpc('rpc_maybe_generate_invoices', {
    p_building_id: buildingId,
  });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function fetchInvoices(buildingId: string, period: string) {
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

export async function fetchRefundDue(buildingId: string) {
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

async function ownerId() { const { data, error } = await supabase.auth.getUser(); if (error) throw error; if (!data.user) throw new Error('Not authenticated'); return data.user.id; }
export async function fetchTickets(buildingId:string){const{data,error}=await supabase.from('support_tickets').select('*').eq('building_id',buildingId).order('created_at',{ascending:false});if(error)throw error;return(data??[])as SupportTicket[]}
export async function createTicket(buildingId:string,title:string,description:string){const uid=await ownerId();const{error}=await supabase.from('support_tickets').insert({owner_id:uid,building_id:buildingId,title:title.trim(),description:description.trim(),category:'maintenance',priority:'medium',status:'open'});if(error)throw error}
export async function updateTicketStatus(id:string,status:SupportTicket['status']){const{error}=await supabase.from('support_tickets').update({status,updated_at:new Date().toISOString()}).eq('id',id);if(error)throw error}
export async function fetchGuestStays(buildingId:string){const{data,error}=await supabase.from('guest_stays').select('*').eq('building_id',buildingId).order('check_in');if(error)throw error;return(data??[])as GuestStay[]}
export async function createGuestStay(input:{building_id:string;bed_id:string;guest_name:string;phone:string;check_in:string;check_out:string;nightly_rate:number}){const uid=await ownerId();const{data:conflicts,error:conflictError}=await supabase.from('guest_stays').select('id').eq('bed_id',input.bed_id).neq('status','cancelled').lt('check_in',input.check_out).gt('check_out',input.check_in);if(conflictError)throw conflictError;if(conflicts?.length)throw new Error('This bed already has a booking for those dates.');const{error}=await supabase.from('guest_stays').insert({...input,owner_id:uid,status:'booked'});if(error)throw error}
export async function addInvoiceCharge(invoiceId: string, label: string, amount: number) {
  const { error } = await supabase.rpc('rpc_add_invoice_charge', {
    p_invoice_id: invoiceId,
    p_label: label,
    p_amount: amount,
  });
  if (error) throw error;
}

export async function fetchTenantDirectory(buildingId: string) {
  const { data, error } = await supabase
    .from('tenants')
    .select('id, full_name, phone, status, monthly_rent, join_date')
    .eq('building_id', buildingId)
    .order('full_name');
  if (error) throw error;
  return (data ?? []) as Tenant[];
}


/* ------------------------------------------------------------------------ */
/* Expenses (owner only) — same tables and rules as the web console          */
/* ------------------------------------------------------------------------ */

export async function fetchExpenses(buildingId: string, from: string, to: string) {
  const { data, error } = await supabase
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
  const uid = await ownerId();
  const { data, error } = await supabase
    .from('expenses')
    .insert({
      owner_id: uid,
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
  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchProfit(buildingId: string, months = 6) {
  const thisMonth = `${todayIST().slice(0, 7)}-01`;
  const from = addMonths(thisMonth, -(months - 1));
  const [inv, exp] = await Promise.all([
    supabase
      .from('monthly_invoices')
      .select('billing_period, amount, status')
      .eq('building_id', buildingId)
      .gte('billing_period', from),
    supabase.from('expenses').select('spent_on, amount, category').eq('building_id', buildingId).gte('spent_on', from),
  ]);
  if (inv.error) throw inv.error;
  if (exp.error) throw exp.error;
  const rows = monthlyProfit(
    (inv.data ?? []) as Pick<MonthlyInvoice, 'billing_period' | 'amount' | 'status'>[],
    (exp.data ?? []) as Pick<Expense, 'spent_on' | 'amount' | 'category'>[],
  );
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
  const { data, error } = await supabase
    .from('building_staff')
    .select('*')
    .eq('building_id', buildingId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as BuildingStaff[];
}

export async function inviteCaretaker(input: { buildingId: string; email: string; fullName: string; phone?: string }) {
  const uid = await ownerId();
  const { data, error } = await supabase
    .from('building_staff')
    .insert({
      owner_id: uid,
      building_id: input.buildingId,
      email: input.email.trim().toLowerCase(),
      full_name: input.fullName.trim(),
      phone: input.phone?.replace(/\D/g, '') || null,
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
  const { error } = await supabase.from('building_staff').delete().eq('id', id);
  if (error) throw error;
}

/* ------------------------------------------------------------------------ */
/* Late fees                                                                 */
/* ------------------------------------------------------------------------ */

export async function updateLateFeeRules(buildingId: string, rules: LateFeeRules) {
  const patch = rules.enabled
    ? {
        late_fee_enabled: true,
        late_fee_grace_days: rules.graceDays,
        late_fee_type: rules.type,
        late_fee_amount: rules.amount,
        late_fee_cap: rules.type === 'per_day' ? rules.cap : null,
      }
    : { late_fee_enabled: false };
  const { data, error } = await supabase.from('pg_buildings').update(patch).eq('id', buildingId).select('*').single();
  if (error) throw error;
  return data as Building;
}

export async function applyLateFees(buildingId: string) {
  const { data, error } = await supabase.rpc('rpc_apply_late_fees', { p_building_id: buildingId });
  if (error) throw error;
  return Number(data ?? 0);
}

export async function waiveLateFee(invoiceId: string) {
  const { error } = await supabase.rpc('rpc_waive_late_fee', { p_invoice_id: invoiceId });
  if (error) throw error;
}

export async function fetchInvoiceCharges(invoiceIds: string[]) {
  const map = new Map<string, InvoiceCharge[]>();
  if (invoiceIds.length === 0) return map;
  const { data, error } = await supabase
    .from('invoice_charges')
    .select('*')
    .in('invoice_id', invoiceIds)
    .order('created_at', { ascending: true });
  if (error) return map;
  for (const c of (data ?? []) as InvoiceCharge[]) {
    const list = map.get(c.invoice_id) ?? [];
    list.push(c);
    map.set(c.invoice_id, list);
  }
  return map;
}
