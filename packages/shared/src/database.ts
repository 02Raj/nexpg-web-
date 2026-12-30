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
  /** Where tenants pay rent by UPI (migration 20261223100000). */
  upi_id?: string | null;
  /** Name shown on the pay page; defaults to the PG name. */
  upi_payee_name?: string | null;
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
  /** Planned move-out date (migration 20261216100000). */
  move_out_on?: string | null;
  /** KYC checklist items marked done (migration 20261217100000). */
  docs_done?: DocKind[];
  created_at: string;
  updated_at: string;
};

export type DepositDeduction = { label: string; amount: number };

export type SecurityDeposit = {
  id: string;
  owner_id: string;
  building_id: string;
  tenant_id: string;
  amount: number;
  status: SecurityStatus;
  refunded_at: string | null;
  /** Settlement details (migration 20261223100000). */
  received_on?: string | null;
  deductions?: DepositDeduction[];
  refund_amount?: number | null;
  refund_mode?: PaymentMode | null;
  settlement_note?: string | null;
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
  /** Public pay-page token (migration 20261223100000). */
  pay_token?: string;
  /** Money received so far; a part-paid bill stays 'pending' (migration 20261216100000). */
  amount_paid?: number;
  created_at: string;
  updated_at: string;
};

/** One payment (full or part) against a bill; each has a per-property receipt number. */
export type InvoicePayment = {
  id: string;
  owner_id: string;
  building_id: string;
  invoice_id: string;
  tenant_id: string;
  amount: number;
  payment_mode: PaymentMode;
  paid_on: string;
  note: string;
  receipt_no: number;
  created_at: string;
};

export type TenantBedMove = {
  id: string;
  owner_id: string;
  building_id: string;
  tenant_id: string;
  from_bed_id: string | null;
  to_bed_id: string | null;
  from_label: string;
  to_label: string;
  old_rent: number;
  new_rent: number;
  moved_at: string;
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
  /** Set when the expense is a staff salary (migration 20261217100000). */
  staff_member_id?: string | null;
  salary_month?: string | null;
  created_at: string;
  updated_at: string;
};

export type PlatformOwnerEmail = {
  id: string;
  owner_id: string;
  to_email: string;
  stage: string;
  subject: string;
  headline: string;
  body: string;
  cta_label: string | null;
  cta_path: string | null;
  resend_id: string | null;
  sent_by: string | null;
  sent_at: string;
};

export type EnquirySource = 'walk_in' | 'call' | 'whatsapp' | 'online' | 'referral' | 'other';
export type EnquiryStatus = 'new' | 'visit_booked' | 'visited' | 'converted' | 'lost';

export type Enquiry = {
  id: string;
  owner_id: string;
  building_id: string;
  full_name: string;
  phone: string;
  source: EnquirySource;
  budget: number | null;
  sharing: number | null;
  move_in_on: string | null;
  status: EnquiryStatus;
  visit_on: string | null;
  follow_up_on: string | null;
  note: string;
  converted_tenant_id: string | null;
  created_at: string;
  updated_at: string;
};

export type DocKind = 'id_proof' | 'photo' | 'agreement' | 'police';

export type TenantDocument = {
  id: string;
  owner_id: string;
  building_id: string;
  tenant_id: string;
  kind: DocKind | 'other';
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
};

export type StaffRole = 'cook' | 'cleaner' | 'security' | 'manager' | 'caretaker' | 'other';

export type StaffMember = {
  id: string;
  owner_id: string;
  building_id: string;
  full_name: string;
  role: StaffRole;
  phone: string | null;
  monthly_salary: number;
  pay_day: number;
  active: boolean;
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
  /** When the owner asked for help adding tenants (setup-help migration). */
  setup_help_requested_at?: string | null;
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
  status: 'new' | 'read' | 'in_progress' | 'resolved' | 'wont_fix' | 'archived';
  /** Issue-inbox fields (migration 20261218100000). */
  priority?: 'low' | 'normal' | 'high';
  admin_reply?: string | null;
  admin_note?: string | null;
  replied_at?: string | null;
  reply_seen_at?: string | null;
  resolved_at?: string | null;
  page_path?: string | null;
  app_version?: string | null;
  updated_at?: string;
  created_at: string;
};

export type UserFeedbackInsert = {
  owner_id: string;
  building_id?: string | null;
  kind: UserFeedback['kind'];
  message: string;
  app_source: UserFeedback['app_source'];
  status?: UserFeedback['status'];
  page_path?: string | null;
  app_version?: string | null;
};

export type GrowthLeadEmailSource = 'website' | 'search' | 'manual' | 'maps';

export type GrowthLead = {
  id: string;
  name: string;
  owner_name: string | null;
  phone: string | null;
  /** Generated in the DB: last 10 digits of phone. Read-only. */
  phone_key?: string | null;
  email?: string | null;
  email_source?: GrowthLeadEmailSource | null;
  email_checked_at?: string | null;
  place_cid?: string | null;
  website?: string | null;
  do_not_contact?: boolean;
  /** Messages sent so far (WhatsApp clicks + emails). */
  touch_count?: number;
  /** IST date the next follow-up is due; null = no more follow-ups. */
  next_follow_up_on?: string | null;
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

export type GrowthLeadCityCursor = {
  city_key: string;
  city: string;
  localities: string[];
  step: number;
  exhausted: boolean;
  runs: number;
  last_run_at: string | null;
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
  tenant?: (Pick<Tenant, 'id' | 'full_name' | 'monthly_rent'> & { move_out_on?: string | null }) | null;
};

export type MonidLeadTier = 'premium' | 'potential' | 'basic' | 'no_contact';
export type MonidLeadStatus =
  | 'new'
  | 'contacted'
  | 'interested'
  | 'follow_up'
  | 'demo_scheduled'
  | 'signed_up'
  | 'not_interested'
  | 'invalid_contact';
/** Website evidence or a manual admin check. Neither proves the number is registered on WhatsApp. */
export type MonidWhatsappStatus = 'published_on_website' | 'confirmed_by_admin' | 'not_found';
export type MonidSiteStatus = 'read' | 'fetch_failed' | 'parked' | 'aggregator' | 'no_website';

export type MonidLead = {
  id: string;
  created_at: string;
  updated_at: string;
  job_id: string | null;
  business_name: string;
  category: string | null;
  state: string | null;
  city: string | null;
  locality: string | null;
  address: string | null;
  phone_e164: string | null;
  phone_key: string | null;
  email: string | null;
  emails: string[];
  email_source_url: string | null;
  whatsapp_status: MonidWhatsappStatus;
  whatsapp_number: string | null;
  whatsapp_source_url: string | null;
  whatsapp_matches_listing: boolean | null;
  website: string | null;
  site_status: MonidSiteStatus | null;
  maps_url: string | null;
  place_id: string | null;
  cid: string | null;
  rating: number | null;
  review_count: number | null;
  tier: MonidLeadTier;
  in_growth_leads: boolean;
  status: MonidLeadStatus;
  notes: string | null;
  follow_up_on: string | null;
  last_contacted_at: string | null;
};

export type MonidJobStatus = 'running' | 'completed' | 'cancelled' | 'failed' | 'limit_reached';
export type MonidJobPhase = 'discover' | 'enrich_home' | 'enrich_contact' | 'finalize' | 'done';

export type MonidSearchJob = {
  id: string;
  created_by: string | null;
  created_by_email: string | null;
  created_at: string;
  updated_at: string;
  finished_at: string | null;
  filters: Record<string, unknown>;
  result_limit: number;
  status: MonidJobStatus;
  phase: MonidJobPhase;
  progress: Record<string, number>;
  cursor: Record<string, unknown>;
  cap_usd: number;
  max_calls: number;
  calls_used: number;
  actual_cost_usd: number;
  step_lock_until: string | null;
  error: string | null;
};

export type MonidApiCall = {
  id: string;
  created_at: string;
  job_id: string | null;
  provider: string;
  endpoint: string;
  run_id: string | null;
  http_status: number | null;
  run_status: string | null;
  provider_http_status: number | null;
  estimated_cost_usd: number;
  cost_usd: number;
  result_count: number | null;
  duration_ms: number | null;
  error_code: string | null;
};

export type MonidSettings = {
  id: boolean;
  per_search_cap_usd: number;
  daily_cap_usd: number;
  max_calls_per_search: number;
  updated_at: string;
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
      invoice_payments: Table<InvoicePayment>;
      tenant_bed_moves: Table<TenantBedMove>;
      expenses: Table<Expense>;
      enquiries: Table<Enquiry>;
      tenant_documents: Table<TenantDocument>;
      staff_members: Table<StaffMember>;
      platform_owner_emails: Table<PlatformOwnerEmail>;
      building_staff: Table<BuildingStaff>;
      apk_download_requests: Table<ApkDownloadRequest>;
      owner_profiles: Table<OwnerProfile>;
      contact_inquiries: Table<ContactInquiry>;
      user_feedback: Table<UserFeedback, UserFeedbackInsert>;
      growth_leads: Table<GrowthLead>;
      growth_lead_city_cursor: Table<GrowthLeadCityCursor>;
      monid_search_jobs: Table<MonidSearchJob>;
      monid_leads: Table<MonidLead>;
      monid_api_calls: Table<MonidApiCall>;
      monid_settings: Table<MonidSettings>;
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
      rpc_settle_security_deposit: {
        Args: { p_deposit_id: string; p_deductions: DepositDeduction[]; p_refund_mode: PaymentMode | null; p_note: string | null };
        Returns: SecurityDeposit;
      };
      rpc_pay_page: {
        Args: { p_token: string };
        Returns: {
          building_name: string;
          upi_id: string | null;
          upi_payee_name: string;
          tenant_first_name: string;
          billing_period: string;
          bill_amount: number;
          balance_due: number;
          status: string;
        }[];
      };
      rpc_generate_invoices: { Args: { p_building_id: string }; Returns: number };
      rpc_maybe_generate_invoices: { Args: { p_building_id: string }; Returns: number };
      rpc_apply_late_fees: { Args: { p_building_id: string }; Returns: number };
      rpc_waive_late_fee: { Args: { p_invoice_id: string }; Returns: undefined };
      rpc_record_payment: {
        Args: { p_invoice_id: string; p_amount: number; p_payment_mode: string; p_paid_on?: string | null; p_note?: string };
        Returns: string;
      };
      rpc_transfer_tenant: { Args: { p_tenant_id: string; p_new_bed_id: string; p_new_rent?: number | null }; Returns: undefined };
      rpc_set_move_out: { Args: { p_tenant_id: string; p_date: string | null }; Returns: undefined };
      rpc_platform_owner_checkin_context: { Args: { p_owner_id: string }; Returns: Json };
      rpc_platform_feedback_list: { Args: Record<string, never>; Returns: Json };
      rpc_platform_update_feedback: {
        Args: { p_id: string; p_status?: string | null; p_priority?: string | null; p_reply?: string | null; p_note?: string | null };
        Returns: undefined;
      };
      rpc_my_feedback: { Args: Record<string, never>; Returns: Json };
      rpc_mark_feedback_replies_seen: { Args: Record<string, never>; Returns: undefined };
      rpc_set_tenant_doc: { Args: { p_tenant_id: string; p_kind: string; p_done: boolean }; Returns: string[] };
      rpc_pay_salary: {
        Args: { p_staff_id: string; p_month: string; p_amount?: number | null; p_paid_on?: string | null };
        Returns: string;
      };
      rpc_add_invoice_charge: { Args: { p_invoice_id: string; p_label: string; p_amount: number }; Returns: undefined };
      rpc_platform_dashboard: { Args: Record<string, never>; Returns: Json };
      rpc_platform_activity: { Args: Record<string, never>; Returns: Json };
      rpc_record_mobile_usage: { Args: { p_platform: string }; Returns: undefined };
      rpc_platform_marketing_funnel: { Args: Record<string, never>; Returns: Json };
      rpc_record_marketing_touch: { Args: { p_visitor_id: string; p_source: string; p_medium: string; p_campaign: string; p_fbclid: string }; Returns: undefined };
      rpc_claim_signup_attribution: { Args: { p_source: string; p_medium: string; p_campaign: string; p_fbclid: string; p_landed_at: string }; Returns: undefined };
      rpc_track_platform_visit: { Args: { p_visitor_id: string; p_session_id: string; p_path: string }; Returns: undefined };
      rpc_platform_list_owners: { Args: Record<string, never>; Returns: Json };
      rpc_platform_set_owner_active: { Args: { p_owner_id: string; p_active: boolean }; Returns: undefined };
      rpc_platform_delete_owner: { Args: { p_owner_id: string }; Returns: undefined };
      rpc_record_platform_issue: {
        Args: {
          p_session_id: string;
          p_kind: string;
          p_platform: string;
          p_path: string;
          p_flow: string;
          p_action: string;
          p_message: string;
          p_detail: string;
          p_email: string;
          p_browser: string;
          p_fingerprint: string;
        };
        Returns: undefined;
      };
      rpc_platform_issues: { Args: Record<string, never>; Returns: Json };
      rpc_request_setup_help: { Args: { p_phone: string }; Returns: undefined };
      rpc_rename_room: { Args: { p_room_id: string; p_name: string }; Returns: undefined };
      rpc_set_room_beds: { Args: { p_room_id: string; p_bed_count: number }; Returns: number };
      rpc_delete_room: { Args: { p_room_id: string }; Returns: undefined };
      rpc_platform_issue_timeline: {
        Args: { p_owner_id: string | null; p_email: string | null; p_session_id: string | null };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
