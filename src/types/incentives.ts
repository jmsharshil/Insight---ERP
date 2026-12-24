export type IncentiveSourceType =
  | "social_media"
  | "google_ads"
  | "existing_student"
  | "seminar_workshop"
  | "other";

export type IncentiveRoleType =
  | "school"
  | "tele_caller"
  | "counsellor"
  | "sales_person"
  | "front_desk"
  | "seminar_taken_by"
  | "seminar_reference_by";

export type IncentiveEntryStatus =
  | "pending_approval"
  | "approved"
  | "payable"
  | "paid"
  | "rejected";

export interface PublicIncentiveSource {
  id: string;
  name: string;
  source_type: IncentiveSourceType;
  source_type_display: string;
  requires_school: boolean;
  school: string | null;
  school_name: string | null;
  branch: string | null;
}

export interface PublicIncentiveSourcesResponse {
  success: boolean;
  data: PublicIncentiveSource[];
  source_types?: { value: IncentiveSourceType; label: string }[];
}

export type SchoolPayoutDestination = "school" | "agent";

export interface IncentiveRoleDistribution {
  id?: string;
  role: string;
  role_label?: string;
  percentage: string | number;
  calculated_amount?: string | number;
}

export interface IncentiveRoleDistributionPayload {
  role: string;
  percentage: string | number;
}

export interface PublicIncentiveSchool {
  id: string;
  name: string;
  city: string;
  branch: string | null;
  payout_to?: SchoolPayoutDestination;
  payout_to_display?: string;
  agent_name?: string;
}

export interface SchoolContactPerson {
  name: string;
  phone?: string;
  email?: string;
}

export interface IncentiveSchool {
  id: string;
  organization?: string;
  branch: string | null;
  branch_name?: string | null;
  name: string;
  city: string;
  address?: string;
  google_map_link?: string;
  contact_person?: string;
  contact_phone?: string;
  contact_email?: string;
  contact_person_2?: string;
  contact_phone_2?: string;
  contact_email_2?: string;
  contact_person_3?: string;
  contact_phone_3?: string;
  contact_email_3?: string;
  contact_persons?: SchoolContactPerson[];
  agent_name?: string;
  agent_contact?: string;
  payout_to?: SchoolPayoutDestination;
  payout_to_display?: string;
  seminar_taken_by?: string | null;
  seminar_taken_by_name?: string | null;
  seminar_reference_by?: string | null;
  seminar_reference_by_name?: string | null;
  commission_slab_1_to_5?: string | number;
  commission_slab_6_to_10?: string | number;
  commission_slab_above_10?: string | number;
  bonus_pct_twelfth_90_plus?: string | number;
  bonus_pct_twelfth_80_to_90?: string | number;
  bonus_pct_cbse?: string | number;
  bonus_pct_english_medium?: string | number;
  is_active: boolean;
  created_by?: string | null;
  created_by_name?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface IncentiveSchoolPayload {
  name: string;
  city?: string;
  address?: string;
  google_map_link?: string;
  branch?: string | null;
  contact_person?: string;
  contact_phone?: string;
  contact_email?: string;
  contact_person_2?: string;
  contact_phone_2?: string;
  contact_email_2?: string;
  contact_person_3?: string;
  contact_phone_3?: string;
  contact_email_3?: string;
  contact_persons?: SchoolContactPerson[];
  agent_name?: string;
  agent_contact?: string;
  payout_to?: SchoolPayoutDestination;
  seminar_taken_by?: string | null;
  seminar_reference_by?: string | null;
  commission_slab_1_to_5?: string | number;
  commission_slab_6_to_10?: string | number;
  commission_slab_above_10?: string | number;
  bonus_pct_twelfth_90_plus?: string | number;
  bonus_pct_twelfth_80_to_90?: string | number;
  bonus_pct_cbse?: string | number;
  bonus_pct_english_medium?: string | number;
  is_active?: boolean;
}

export interface SchoolExcelUploadResult {
  total_rows: number;
  created_count: number;
  updated_count: number;
  error_count: number;
  linked_to_source?: string | null;
  expected_columns?: string[];
  created_schools: IncentiveSchool[];
  updated_schools: IncentiveSchool[];
  errors: ExcelUploadErrorRow[];
}

export interface IncentiveBreakdown {
  id: string;
  organization?: string;
  branch: string | null;
  branch_name?: string | null;
  year: number;
  total_incentive_amount: string | number;
  role_distributions: IncentiveRoleDistribution[];
  total_percentage?: string | number;
  description?: string;
  is_active: boolean;
  created_by?: string | null;
  created_by_name?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface IncentiveBreakdownPayload {
  year: number;
  branch?: string | null;
  total_incentive_amount: string | number;
  role_distributions: IncentiveRoleDistributionPayload[];
  description?: string;
  is_active?: boolean;
}

export interface IncentiveSource {
  id: string;
  organization?: string;
  branch: string | null;
  branch_name?: string | null;
  name: string;
  source_type: IncentiveSourceType;
  source_type_display?: string;
  requires_school: boolean;
  school: string | null;
  school_name?: string | null;
  total_incentive_amount: string | number;
  commission_amount?: string | number;
  distributable_incentive_amount?: string | number;
  school_percentage?: string | number;
  role_distributions?: IncentiveRoleDistribution[];
  // Legacy optional fields (for backward compatibility with older payloads)
  tele_caller_percentage?: string | number;
  counsellor_percentage?: string | number;
  sales_person_percentage?: string | number;
  front_desk_percentage?: string | number;
  total_percentage?: string | number;
  description?: string;
  is_active: boolean;
  created_by?: string | null;
  created_by_name?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface IncentiveSourcePayload {
  name: string;
  source_type: IncentiveSourceType;
  requires_school?: boolean;
  school?: string | null;
  branch?: string | null;
  total_incentive_amount?: string | number;
  commission_amount?: string | number;
  school_percentage?: string | number;
  role_distributions?: IncentiveRoleDistributionPayload[];
  description?: string;
  is_active?: boolean;
}

export interface IncentiveEntry {
  id: string;
  organization?: string;
  branch: string | null;
  branch_name?: string | null;
  source: string;
  source_name: string;
  source_type: IncentiveSourceType;
  lead?: number | string | null;
  admission?: number | string | null;
  admission_code?: string | null;
  student: string;
  student_name: string;
  admission_number?: string | null;
  role_type: IncentiveRoleType;
  role_type_display: string;
  recipient_user: string | null;
  recipient_user_name?: string | null;
  recipient_user_email?: string | null;
  recipient_user_role?: string | null;
  recipient_joining_date?: string | null;
  school: string | null;
  school_name?: string | null;
  school_name_manual?: string;
  recipient_display_name?: string;
  total_incentive_amount: string | number;
  commission_amount?: string | number;
  distributable_amount?: string | number;
  percentage: string | number;
  amount: string | number;
  status: IncentiveEntryStatus;
  status_display: string;
  reviewed_by?: string | null;
  reviewed_by_name?: string | null;
  reviewed_at?: string | null;
  review_notes?: string;
  rejection_reason?: string;
  earned_date: string;
  cycle_start_date?: string | null;
  cycle_end_date?: string | null;
  payout_month?: number | null;
  payout_year?: number | null;
  payout_month_label?: string | null;
  released_at?: string | null;
  payroll_run?: string | null;
  payslip?: string | null;
  is_paid: boolean;
  paid_at?: string | null;
  payment_reference?: string;
  whatsapp_notified_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  count: number;
  next: string | null;
  previous: string | null;
  page_size?: number;
  data: T[];
}

export interface IncentiveDashboardStatusItem {
  label: string;
  count: number;
  total_amount: string;
}

export interface IncentiveDashboardData {
  status_summary: Record<IncentiveEntryStatus, IncentiveDashboardStatusItem>;
  role_breakdown: {
    role_type: IncentiveRoleType;
    count: number;
    total_amount: string;
  }[];
  upcoming_annual_payouts: {
    payout_year: number;
    payout_month: number;
    count: number;
    total_amount: string;
    label: string;
  }[];
  active_sources_count: number;
  active_schools_count: number;
}

export interface MyIncentivesData {
  joining_date: string | null;
  current_cycle: {
    cycle_start_date: string;
    cycle_end_date: string;
    payout_month: number;
    payout_year: number;
    payout_label: string;
  } | null;
  summary: Record<IncentiveEntryStatus, { count: number; amount: string }>;
  entries: IncentiveEntry[];
}

export interface SchoolPayoutSummary {
  school_id: string | null;
  school_name: string;
  entries_count: number;
  pending_approval_amount: string;
  approved_amount: string;
  payable_amount: string;
  paid_amount: string;
  total_eligible_amount: string;
}

export interface SchoolPayoutsData {
  schools_summary: SchoolPayoutSummary[];
  entries: IncentiveEntry[];
}

export interface ExcelUploadCreatedLead {
  row: number;
  lead_id: number | string;
  name: string;
  source?: string;
  school?: string;
}

export interface ExcelUploadErrorRow {
  row: number;
  error?: string;
  errors?: Record<string, string[]> | string;
}

export interface ExcelUploadResult {
  total_rows: number;
  created_count: number;
  error_count: number;
  created_leads: ExcelUploadCreatedLead[];
  errors: ExcelUploadErrorRow[];
}

export interface IncentivePayslipNote {
  id: string;
  earned_date: string;
  student_name: string;
  admission_number?: string | null;
  source_name: string;
  role_type: IncentiveRoleType;
  role_display: string;
  percentage: number;
  amount: number;
  cycle_start_date?: string | null;
  cycle_end_date?: string | null;
  status: IncentiveEntryStatus;
}

export interface UserRetentionIncentiveSummary {
  total_users: number;
  total_retention_deducted: string | number;
  total_retention_refunded: string | number;
  total_retention_balance: string | number;
  total_incentive_amount: string | number;
  total_incentive_pending_approval: string | number;
  total_incentive_approved: string | number;
  total_incentive_payable: string | number;
  total_incentive_paid: string | number;
  total_incentive_unpaid: string | number;
  combined_pending_total: string | number;
}

export interface UserRetentionIncentiveItem {
  user_id: string;
  name: string;
  employee_id: string;
  email: string;
  role: string;
  branch_id: string | null;
  branch_name: string | null;
  joining_date: string | null;
  retention_percentage: string | number;
  total_retention_deducted: string | number;
  total_retention_refunded: string | number;
  balance_retention_amount: string | number;
  total_incentive_amount: string | number;
  incentive_pending_approval: string | number;
  incentive_approved: string | number;
  incentive_payable: string | number;
  incentive_paid: string | number;
  incentive_unpaid: string | number;
  combined_pending_total: string | number;
  incentive_entries_count: number;
}

export interface UserRetentionIncentiveStudentEntry {
  entry_id: string;
  student_id: string;
  student_name: string;
  admission_number: string | null;
  course: string | null;
  source_name: string | null;
  school_name: string | null;
  role_type: string;
  role_display: string;
  total_incentive_amount: string | number;
  commission_amount: string | number;
  distributable_amount: string | number;
  percentage: string | number;
  amount: string | number;
  status: string;
  earned_date: string;
  payout_month: number | null;
  payout_year: number | null;
  is_paid: boolean;
}

export interface UserRetentionIncentiveMonthlyItem {
  month: number;
  year: number;
  month_label: string;
  retention_amount: string | number;
  retention_refund_amount: string | number;
  is_disbursed: boolean;
  incentive_amount: string | number;
  incentive_pending_approval: string | number;
  incentive_approved: string | number;
  incentive_payable: string | number;
  incentive_paid: string | number;
  incentive_entries_count: number;
  student_incentives: UserRetentionIncentiveStudentEntry[];
}

export interface UserRetentionIncentiveDetail extends UserRetentionIncentiveItem {
  monthly_breakdown: UserRetentionIncentiveMonthlyItem[];
  student_incentive_breakdown: UserRetentionIncentiveStudentEntry[];
}

export interface UserRetentionIncentivesListResponse {
  success: boolean;
  count: number;
  summary: UserRetentionIncentiveSummary;
  data: UserRetentionIncentiveItem[];
}
