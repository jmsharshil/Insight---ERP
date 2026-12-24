import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import type {
  ExcelUploadResult,
  IncentiveBreakdown,
  IncentiveBreakdownPayload,
  IncentiveDashboardData,
  IncentiveEntry,
  IncentiveSchool,
  IncentiveSchoolPayload,
  IncentiveSource,
  IncentiveSourcePayload,
  MyIncentivesData,
  PaginatedResponse,
  PublicIncentiveSchool,
  PublicIncentiveSourcesResponse,
  SchoolExcelUploadResult,
  SchoolPayoutsData,
  UserRetentionIncentiveDetail,
  UserRetentionIncentivesListResponse,
} from "@/types/incentives";

const BASE_URL = import.meta.env.VITE_APP_BASE_URL || "";

function getAuthHeaders(): Record<string, string> {
  try {
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

function buildQuery(params?: Record<string, string | number | boolean | undefined | null>): string {
  if (!params) return "";
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "all") {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : "";
}

async function requestIncentives<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  endPoint: string,
  options?: {
    data?: unknown;
    auth?: boolean;
    isMultipart?: boolean;
    unwrapData?: boolean;
  }
): Promise<T> {
  const { data, auth = true, isMultipart = false, unwrapData = true } = options || {};
  const headers: Record<string, string> = auth ? { ...getAuthHeaders() } : {};
  if (isMultipart) {
    headers["Content-Type"] = "multipart/form-data";
  }

  const res = await axiosRequest({
    baseURL: BASE_URL,
    method,
    url: endPoint,
    data,
    headers,
    timeout: 60000,
  });

  const payload = res.data;
  if (unwrapData && payload && typeof payload === "object" && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
}

export const incentiveService = {
  /* ── Public Form Dropdowns (AllowAny) ── */
  getPublicSources: (params?: { branch_id?: string; organization_id?: string }) =>
    requestIncentives<PublicIncentiveSourcesResponse>(
      "GET",
      `${API.INCENTIVES.PUBLIC_SOURCES}${buildQuery(params)}`,
      { auth: false, unwrapData: false }
    ),

  getPublicSchools: (params?: {
    source_id?: string;
    branch_id?: string;
    organization_id?: string;
    search?: string;
  }) =>
    requestIncentives<PublicIncentiveSchool[]>(
      "GET",
      `${API.INCENTIVES.PUBLIC_SCHOOLS}${buildQuery(params)}`,
      { auth: false }
    ),

  /* ── School Master CRUD ── */
  listSchools: (params?: {
    is_active?: boolean;
    branch_id?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }) =>
    requestIncentives<PaginatedResponse<IncentiveSchool>>(
      "GET",
      `${API.INCENTIVES.SCHOOLS}${buildQuery(params)}`,
      { unwrapData: false }
    ),

  createSchool: (payload: IncentiveSchoolPayload) =>
    requestIncentives<IncentiveSchool>("POST", API.INCENTIVES.SCHOOLS, { data: payload }),

  updateSchool: (id: string, payload: Partial<IncentiveSchoolPayload>) =>
    requestIncentives<IncentiveSchool>("PATCH", API.INCENTIVES.SCHOOL_DETAIL(id), { data: payload }),

  deleteSchool: (id: string) =>
    requestIncentives<{ success: boolean; message?: string }>(
      "DELETE",
      API.INCENTIVES.SCHOOL_DETAIL(id),
      { unwrapData: false }
    ),

  downloadSchoolExcelTemplate: async (): Promise<Blob> => {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      method: "GET",
      url: API.INCENTIVES.SCHOOLS_EXCEL_TEMPLATE,
      headers: getAuthHeaders(),
      responseType: "blob",
      timeout: 60000,
    });
    return res.data as Blob;
  },

  uploadSchoolsExcel: (formData: FormData) =>
    requestIncentives<{ success: boolean; message: string; data: SchoolExcelUploadResult }>(
      "POST",
      API.INCENTIVES.SCHOOLS_EXCEL_UPLOAD,
      { data: formData, isMultipart: true, unwrapData: false }
    ),

  /* ── Yearly Incentive Breakdowns (Global Rules) ── */
  listBreakdowns: (params?: {
    year?: number | string;
    is_active?: boolean;
    branch_id?: string;
    page?: number;
    page_size?: number;
  }) =>
    requestIncentives<PaginatedResponse<IncentiveBreakdown>>(
      "GET",
      `${API.INCENTIVES.BREAKDOWNS}${buildQuery(params)}`,
      { unwrapData: false }
    ),

  createBreakdown: (payload: IncentiveBreakdownPayload) =>
    requestIncentives<{
      success: boolean;
      message: string;
      applied_sources_count?: number;
      data: IncentiveBreakdown;
    }>("POST", API.INCENTIVES.BREAKDOWNS, { data: payload, unwrapData: false }),

  updateBreakdown: (id: string, payload: Partial<IncentiveBreakdownPayload>) =>
    requestIncentives<{
      success: boolean;
      message: string;
      applied_sources_count?: number;
      data: IncentiveBreakdown;
    }>("PATCH", API.INCENTIVES.BREAKDOWN_DETAIL(id), { data: payload, unwrapData: false }),

  deleteBreakdown: (id: string) =>
    requestIncentives<{ success: boolean; message?: string }>(
      "DELETE",
      API.INCENTIVES.BREAKDOWN_DETAIL(id),
      { unwrapData: false }
    ),

  applyBreakdown: (id: string) =>
    requestIncentives<{
      success: boolean;
      message: string;
      applied_sources_count?: number;
      data?: IncentiveBreakdown;
    }>("POST", API.INCENTIVES.BREAKDOWN_APPLY(id), { data: {}, unwrapData: false }),

  /* ── Incentive Sources & Rules CRUD ── */
  listSources: (params?: {
    source_type?: string;
    is_active?: boolean;
    requires_school?: boolean;
    branch_id?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }) =>
    requestIncentives<PaginatedResponse<IncentiveSource>>(
      "GET",
      `${API.INCENTIVES.SOURCES}${buildQuery(params)}`,
      { unwrapData: false }
    ),

  createSource: (payload: IncentiveSourcePayload) =>
    requestIncentives<IncentiveSource>("POST", API.INCENTIVES.SOURCES, { data: payload }),

  updateSource: (id: string, payload: Partial<IncentiveSourcePayload>) =>
    requestIncentives<IncentiveSource>("PATCH", API.INCENTIVES.SOURCE_DETAIL(id), { data: payload }),

  deleteSource: (id: string) =>
    requestIncentives<{ success: boolean; message?: string }>(
      "DELETE",
      API.INCENTIVES.SOURCE_DETAIL(id),
      { unwrapData: false }
    ),

  /* ── Sales Excel Lead Upload ── */
  downloadLeadExcelTemplate: async (): Promise<Blob> => {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      method: "GET",
      url: API.INCENTIVES.LEADS_EXCEL_TEMPLATE,
      headers: getAuthHeaders(),
      responseType: "blob",
      timeout: 60000,
    });
    return res.data as Blob;
  },

  uploadLeadsExcel: (formData: FormData) =>
    requestIncentives<{ success: boolean; message: string; data: ExcelUploadResult }>(
      "POST",
      API.INCENTIVES.LEADS_EXCEL_UPLOAD,
      { data: formData, isMultipart: true, unwrapData: false }
    ),

  /* ── Incentive Entries & Super Admin Review ── */
  listEntries: (params?: {
    status?: string;
    role_type?: string;
    source?: string;
    school?: string;
    recipient_user?: string;
    student?: string;
    branch?: string;
    payout_year?: number | string;
    payout_month?: number | string;
    is_paid?: boolean | string;
    search?: string;
    page?: number;
    page_size?: number;
  }) =>
    requestIncentives<PaginatedResponse<IncentiveEntry>>(
      "GET",
      `${API.INCENTIVES.ENTRIES}${buildQuery(params)}`,
      { unwrapData: false }
    ),

  updateEntry: (
    id: string,
    payload: {
      recipient_user?: string | null;
      school?: string | null;
      school_name_manual?: string;
      amount?: string | number;
      review_notes?: string;
    }
  ) =>
    requestIncentives<IncentiveEntry>("PATCH", API.INCENTIVES.ENTRY_DETAIL(id), { data: payload }),

  approveEntry: (
    id: string,
    payload?: {
      recipient_user?: string | null;
      school?: string | null;
      school_name_manual?: string;
      amount?: string | number;
      review_notes?: string;
    }
  ) =>
    requestIncentives<IncentiveEntry>("POST", API.INCENTIVES.ENTRY_APPROVE(id), {
      data: payload || {},
    }),

  rejectEntry: (id: string, payload: { rejection_reason: string }) =>
    requestIncentives<IncentiveEntry>("POST", API.INCENTIVES.ENTRY_REJECT(id), { data: payload }),

  bulkReviewEntries: (payload: {
    action: "approve" | "reject";
    entry_ids?: string[];
    student_id?: string;
    review_notes?: string;
    rejection_reason?: string;
  }) =>
    requestIncentives<{ success: boolean; message: string; count: number; data: IncentiveEntry[] }>(
      "POST",
      API.INCENTIVES.ENTRIES_BULK_REVIEW,
      { data: payload, unwrapData: false }
    ),

  calculateForStudent: (studentId: string, force = false) =>
    requestIncentives<{ success: boolean; message: string; count: number; data: IncentiveEntry[] }>(
      "POST",
      API.INCENTIVES.CALCULATE(studentId),
      { data: { force }, unwrapData: false }
    ),

  /* ── Annual Release, School Payout Ledger, WhatsApp & Dashboards ── */
  releaseDueIncentives: (payload?: { year?: number; month?: number; branch_id?: string }) =>
    requestIncentives<{
      success: boolean;
      message: string;
      count: number;
      total_amount: string;
      data: IncentiveEntry[];
    }>("POST", API.INCENTIVES.RELEASE_DUE, { data: payload || {}, unwrapData: false }),

  getSchoolPayouts: (params?: { school_id?: string; status?: string }) =>
    requestIncentives<SchoolPayoutsData>(
      "GET",
      `${API.INCENTIVES.SCHOOL_PAYOUTS}${buildQuery(params)}`
    ),

  markSchoolPayoutPaid: (
    id: string,
    payload: { payment_reference: string; review_notes?: string }
  ) =>
    requestIncentives<IncentiveEntry>("POST", API.INCENTIVES.SCHOOL_PAYOUT_MARK_PAID(id), {
      data: payload,
    }),

  notifyWhatsapp: (payload: { payslip_id?: string; payroll_run_id?: string }) =>
    requestIncentives<{ success: boolean; message: string; sent_count: number }>(
      "POST",
      API.INCENTIVES.NOTIFY_WHATSAPP,
      { data: payload, unwrapData: false }
    ),

  getDashboard: () => requestIncentives<IncentiveDashboardData>("GET", API.INCENTIVES.DASHBOARD),

  getMyIncentives: (params?: { status?: string }) =>
    requestIncentives<MyIncentivesData>(
      "GET",
      `${API.INCENTIVES.MY_INCENTIVES}${buildQuery(params)}`
    ),

  /* ── Admin: User-Wise Retention & Incentives ── */
  getUserRetentionIncentives: (params?: {
    branch_id?: string;
    role?: string;
    search?: string;
  }) =>
    requestIncentives<UserRetentionIncentivesListResponse>(
      "GET",
      `${API.INCENTIVES.USER_RETENTION_INCENTIVES}${buildQuery(params)}`,
      { unwrapData: false }
    ),

  getUserRetentionIncentiveDetail: (userId: string) =>
    requestIncentives<UserRetentionIncentiveDetail>(
      "GET",
      API.INCENTIVES.USER_RETENTION_INCENTIVE_DETAIL(userId)
    ),
};
