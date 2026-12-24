import type {
  IncentiveEntryStatus,
  IncentiveRoleType,
  IncentiveSourceType,
} from "@/types/incentives";

export function formatINR(value: string | number | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "₹0.00";
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const ENTRY_STATUS_META: Record<
  IncentiveEntryStatus,
  { label: string; badgeClass: string }
> = {
  pending_approval: {
    label: "Pending Approval",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  approved: {
    label: "Approved (Annual Cycle)",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
  },
  payable: {
    label: "Payable (In Payslip)",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
  },
  paid: {
    label: "Paid / Disbursed",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  rejected: {
    label: "Rejected",
    badgeClass: "bg-red-100 text-red-800 border-red-200",
  },
};

export const ROLE_TYPE_LABELS: Record<IncentiveRoleType, string> = {
  school: "School / Institute",
  tele_caller: "Tele Caller",
  counsellor: "Counsellor",
  sales_person: "Sales Person",
  front_desk: "Front Desk",
  seminar_taken_by: "Seminar Taken By",
  seminar_reference_by: "Seminar Reference By",
};

export const SOURCE_TYPE_OPTIONS: { value: IncentiveSourceType; label: string }[] = [
  { value: "social_media", label: "Social Media" },
  { value: "google_ads", label: "Google Ads" },
  { value: "existing_student", label: "Existing Student" },
  { value: "seminar_workshop", label: "Seminar / Workshop" },
  { value: "other", label: "Other" },
];

export const NON_SCHOOL_SOURCE_TYPES = new Set<IncentiveSourceType>([
  "social_media",
  "google_ads",
  "existing_student",
]);

export const MONTH_OPTIONS = [
  { value: 1, label: "January" },
  { value: 2, label: "February" },
  { value: 3, label: "March" },
  { value: 4, label: "April" },
  { value: 5, label: "May" },
  { value: 6, label: "June" },
  { value: 7, label: "July" },
  { value: 8, label: "August" },
  { value: 9, label: "September" },
  { value: 10, label: "October" },
  { value: 11, label: "November" },
  { value: 12, label: "December" },
];

export function extractApiError(err: any, fallback = "Something went wrong."): string {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (typeof data.message === "string" && data.message.trim()) return data.message;
  if (typeof data.detail === "string" && data.detail.trim()) return data.detail;
  if (data.errors && typeof data.errors === "object") {
    const firstKey = Object.keys(data.errors)[0];
    const firstVal = data.errors[firstKey];
    if (Array.isArray(firstVal) && firstVal[0]) return String(firstVal[0]);
    if (typeof firstVal === "string") return firstVal;
  }
  return fallback;
}
