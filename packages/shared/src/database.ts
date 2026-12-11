export type BedStatus = 'empty' | 'occupied';
export type TenantStatus = 'active' | 'vacated';
export type SecurityStatus = 'held' | 'refund_due' | 'refunded';
export type InvoiceStatus = 'pending' | 'paid';
export type PaymentMode = 'upi' | 'bank' | 'cash';
export type LateFeeType = 'flat' | 'per_day';
export type ExpenseCategory =
  | 'electricity'
  | 'water'
  | 'salary'
  | 'maintenance'
  | 'groceries'
  | 'internet'
  | 'rent'
  | 'other';

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Building = {
  id: string;
  owner_id: string;
  name: string;
  city: string;
  state: string | null;
  address: string | null;
  billing_date: number;
  logo_url?: string | null;
  /** Late-fee rules (migration 20261207120000). Optional so older rows/types still fit. */
  late_fee_enabled?: boolean;
  late_fee_grace_days?: number;
  late_fee_type?: LateFeeType;
  late_fee_amount?: number;
  late_fee_cap?: number | null;
  late_fee_since?: string | null;
  created_at: string;
  updated_at: string;
};

export type Room = {
  id: string;
  owner_id: string;
  building_id: string;
  name: string;
  sort_order: number;
  created_at: string;
};

export type Bed = {
  id: string;
  owner_id: string;
  building_id: string;
  room_id: string;
  label: string;
  status: BedStatus;
  created_at: string;
  updated_at: string;
};

export type Tenant = {
  id: string;
  owner_id: string;
  building_id: string;
  bed_id: string;
  full_name: string;
  phone: string;
  monthly_rent: number;
  join_date: string;
  status: TenantStatus;
  vacated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type SecurityDeposit = {
  id: string;
  owner_id: string;
  building_id: string;
  tenant_id: string;
  amount: number;
  status: SecurityStatus;
  refunded_at: string | null;
  created_at: string;
  updated_at: string;
};

export type MonthlyInvoice = {
  id: string;
  owner_id: string;
  building_id: string;
  tenant_id: string;
  billing_period: string;
  amount: number;
  is_prorated: boolean;
  status: InvoiceStatus;
  payment_mode: PaymentMode | null;
  paid_at: string | null;
  late_fee_waived?: boolean;
  created_at: string;
  updated_at: string;
};

export type InvoiceCharge = {
  id: string;
  owner_id: string;
  building_id: string;
  invoice_id: string;
  label: string;
  amount: number;
  kind?: 'manual' | 'late_fee';
  created_at: string;
};

export type Expense = {
  id: string;
  owner_id: string;
  building_id: string;
  category: ExpenseCategory;
  amount: number;
  spent_on: string;
  note: string;
  created_at: string;
  updated_at: string;
};

export type BuildingStaff = {
  id: string;
  owner_id: string;
  building_id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: 'caretaker';
  created_at: string;
};

export type SupportTicket = {
  id: string; owner_id: string; building_id: string; tenant_id: string | null;
  title: string; description: string; category: 'maintenance' | 'billing' | 'other';
  priority: 'low' | 'medium' | 'high'; status: 'open' | 'in_progress' | 'resolved' | 'closed';
  created_at: string; updated_at: string;
};

export type GuestStay = {
  id: string; owner_id: string; building_id: string; bed_id: string;
  guest_name: string; phone: string; check_in: string; check_out: string;
  nightly_rate: number; status: 'booked' | 'checked_in' | 'checked_out' | 'cancelled';
  created_at: string; updated_at: string;
};


export type ApkDownloadRequest = {
  id: string;
  owner_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  status: 'pending' | 'ready' | 'downloaded';
  download_url: string | null;
  requested_at: string;
  download_ready_at: string | null;
  downloaded_at: string | null;
  created_at: string;
  updated_at: string;
};

export type OwnerProfile = {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  is_active: boolean;
  deactivated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ContactInquiry = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  topic: string;
  message: string;
  status: string;
  created_at: string;
};

export type UserFeedback = {
  id: string;
  owner_id: string;
  owner_email: string | null;
  building_id: string | null;
  kind: 'bug' | 'feature' | 'problem' | 'ux';
  message: string;
  app_source: 'web' | 'android' | 'ios' | 'unknown';
  status: 'new' | 'read' | 'archived';
  created_at: string;
};

export type UserFeedbackInsert = {
  owner_id: string;
  building_id?: string | null;
  kind: UserFeedback['kind'];
  message: string;
  app_source: UserFeedback['app_source'];
  status?: UserFeedback['status'];
};

export type GrowthLead = {
  id: string;
  name: string;
  owner_name: string | null;
  phone: string;
  email?: string | null;
  city: string;
  area: string | null;
  source: string;
  status: 'new' | 'contacted' | 'interested' | 'converted' | 'rejected';
  ai_pitch: string | null;
  email_body?: string | null;
  notes: string | null;
  last_contacted_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PlatformMetaLead = {
  id: string;
  external_id: string;
  source: 'csv' | 'manual' | 'api';
  full_name: string;
  email: string;
  phone: string;
  campaign: string;
  submitted_at: string;
  created_at: string;
  created_by: string | null;
};

export type PlatformMarketingSettings = {
  id: boolean;
  ad_spend_inr: number;
  updated_at: string;
};

export type OccupancyCell = Bed & {
  room_name: string;
  tenant?: Pick<Tenant, 'id' | 'full_name' | 'monthly_rent'> | null;
};

type Table<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      pg_buildings: Table<Building>;
      pg_rooms: Table<Room>;
      pg_beds: Table<Bed>;
      tenants: Table<Tenant>;
      security_deposits: Table<SecurityDeposit>;
      monthly_invoices: Table<MonthlyInvoice>;
      support_tickets: Table<SupportTicket>;
      guest_stays: Table<GuestStay>;
      invoice_charges: Table<InvoiceCharge>;
      expenses: Table<Expense>;
      building_staff: Table<BuildingStaff>;
      apk_download_requests: Table<ApkDownloadRequest>;
      owner_profiles: Table<OwnerProfile>;
      contact_inquiries: Table<ContactInquiry>;
      user_feedback: Table<UserFeedback, UserFeedbackInsert>;
      growth_leads: Table<GrowthLead>;
      platform_meta_leads: Table<PlatformMetaLead>;
      platform_marketing_settings: Table<PlatformMarketingSettings>;
    };
    Views: Record<string, never>;
    Functions: {
      rpc_add_room_with_beds: {
        Args: { p_building_id: string; p_name: string; p_bed_count: number };
        Returns: string;
      };
      rpc_add_tenant: {
        Args: {
          p_bed_id: string;
          p_full_name: string;
          p_phone: string;
          p_monthly_rent: number;
          p_security_amount: number;
          p_join_date: string;
        };
        Returns: string;
      };
      rpc_vacate_tenant: { Args: { p_tenant_id: string }; Returns: undefined };
      rpc_mark_invoice_paid: {
        Args: { p_invoice_id: string; p_payment_mode: PaymentMode };
        Returns: undefined;
      };
      rpc_mark_security_refunded: { Args: { p_deposit_id: string }; Returns: undefined };
      rpc_generate_invoices: { Args: { p_building_id: string }; Returns: number };
      rpc_maybe_generate_invoices: { Args: { p_building_id: string }; Returns: number };
      rpc_apply_late_fees: { Args: { p_building_id: string }; Returns: number };
      rpc_waive_late_fee: { Args: { p_invoice_id: string }; Returns: undefined };
      rpc_add_invoice_charge: { Args: { p_invoice_id: string; p_label: string; p_amount: number }; Returns: undefined };
      rpc_platform_dashboard: { Args: Record<string, never>; Returns: Json };
      rpc_platform_activity: { Args: Record<string, never>; Returns: Json };
      rpc_platform_marketing_funnel: { Args: Record<string, never>; Returns: Json };
      rpc_record_marketing_touch: { Args: { p_visitor_id: string; p_source: string; p_medium: string; p_campaign: string; p_fbclid: string }; Returns: undefined };
      rpc_claim_signup_attribution: { Args: { p_source: string; p_medium: string; p_campaign: string; p_fbclid: string; p_landed_at: string }; Returns: undefined };
      rpc_track_platform_visit: { Args: { p_visitor_id: string; p_session_id: string; p_path: string }; Returns: undefined };
      rpc_platform_list_owners: { Args: Record<string, never>; Returns: Json };
      rpc_platform_set_owner_active: { Args: { p_owner_id: string; p_active: boolean }; Returns: undefined };
      rpc_platform_delete_owner: { Args: { p_owner_id: string }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
