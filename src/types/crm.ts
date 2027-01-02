/**
 * Re-export CRM-related types from their source locations.
 * Provides a stable import path: `import { APILead } from "@/types/crm"`
 */

/**
 * Re-export CRM-related types from their source locations.
 * Provides a stable import path: `import { APILead } from "@/types/crm"`
 */

export type { APILead } from "@/redux/slices/crmSlice";
export type { LeadStatus } from "@/constants/dummy/crm";

export interface LeadTransferRequest {
  id: string | number;
  lead_id: string | number;
  lead_name?: string;
  requested_by_name?: string;
  requested_by?: string; // UUID of the telecaller
  reviewed_by?: string;  // UUID of the reviewer
  reviewed_by_name?: string;
  assigned_to?: string;  // UUID of the counsellor the lead is transferred to
  assigned_to_name?: string; // name of the counsellor the lead is transferred to
  reason: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  updated_at?: string;
}

export interface ScholarshipCriterion {
  value: string;
  label: string;
  requires_student_name: boolean;
}

export interface LeadScholarshipItem {
  slot: number;
  criteria: string;
  criteria_display: string;
  amount: string;
  student_reference_name?: string;
}

export interface LeadScholarship {
  id: number | string;
  lead: number | string;
  lead_name?: string;
  lead_phone?: string;
  lead_course?: string;
  lead_course_display?: string;
  lead_branch_id?: string | null;
  lead_branch_name?: string | null;
  admission_id?: number | string | null;
  admission_code?: string | null;
  scholarship_1_criteria?: string;
  scholarship_1_criteria_display?: string;
  scholarship_1_amount?: string | number;
  scholarship_2_criteria?: string;
  scholarship_2_criteria_display?: string;
  scholarship_2_amount?: string | number;
  student_reference_name?: string | null;
  total_scholarship_amount: string | number;
  applied_scholarship_amount: string | number;
  items?: LeadScholarshipItem[];
  status: "pending" | "approved" | "rejected";
  status_display?: string;
  is_approved?: boolean;
  note?: string;
  review_note?: string;
  requested_by_id?: string | null;
  requested_by_name?: string | null;
  reviewed_by_id?: string | null;
  reviewed_by_name?: string | null;
  reviewed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ScholarshipListSummary {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface ScholarshipFormValues {
  enabled: boolean;
  scholarship_1_criteria: string;
  scholarship_1_amount: string;
  scholarship_2_criteria: string;
  scholarship_2_amount: string;
  student_reference_name: string;
}

export interface AdmissionFeeBreakdown {
  institute_fees?: string | number;
  original_total_fees?: string | number;
  scholarship_status?: "pending" | "approved" | "rejected" | null;
  scholarship_status_display?: string | null;
  scholarship_applied?: boolean;
  scholarship_items?: LeadScholarshipItem[];
  student_reference_name?: string | null;
  requested_scholarship_amount?: string | number;
  scholarship_amount?: string | number;
  net_institute_fees?: string | number;
  total_fees?: string | number;
  token_amount?: string | number;
  icsi_registration_fees?: string | number;
  icsi_exam_fees?: string | number;
  icsi_discount_percent?: number;
  icsi_fees_total?: string | number;
  total_payable_fees?: string | number;
  paid_amount?: string | number;
  remaining_fees?: string | number;
}
