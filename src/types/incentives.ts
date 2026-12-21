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
  | "front_desk";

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

export interface PublicIncentiveSchool {
  id: string;
  name: string;
  city: string;
  branch: string | null;
}

export interface IncentiveSchool {
  id: string;
  organization?: string;
  branch: string | null;
  branch_name?: string | null;
  name: string;
  city: string;
  address?: string;
  contact_person?: string;
  contact_phone?: string;
  contact_email?: string;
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
  branch?: string | null;
  contact_person?: string;
  contact_phone?: string;
  contact_email?: string;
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
  school_percentage: string | number;
  tele_caller_percentage: string | number;
  counsellor_percentage: string | number;
  sales_person_percentage: string | number;
  front_desk_percentage: string | number;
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
  total_incentive_amount: string | number;
  commission_amount?: string | number;
  school_percentage: string | number;
  tele_caller_percentage: string | number;
  counsellor_percentage: string | number;
  sales_person_percentage: string | number;
  front_desk_percentage: string | number;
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
