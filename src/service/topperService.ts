import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";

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

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

function buildQuery(params?: QueryParams): string {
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

async function get<T = any>(url: string, params?: QueryParams): Promise<T> {
  const res = await axiosRequest({
    baseURL: BASE_URL,
    url: `${url}${buildQuery(params)}`,
    method: "GET",
    headers: { ...getAuthHeaders() },
  });
  return res.data;
}

/**
 * API client for Topper Students management, attendance, and results endpoints.
 */
export const topperService = {
  async setStudentTopper(studentId: string, isTopper: boolean): Promise<any> {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      url: API.STUDENTS.TOPPER(studentId),
      method: "POST",
      data: { is_topper: isTopper },
      headers: { ...getAuthHeaders() },
    });
    return res.data;
  },

  getTopperStudents: (params?: QueryParams) => get(API.STUDENTS.TOPPERS, params),
  getTopperStudentsBatchWise: (params?: QueryParams) => get(API.STUDENTS.TOPPERS_BATCH_WISE, params),

  getTopperAttendanceBatchWise: (params?: QueryParams) => get(API.ATTENDANCE.TOPPERS_BATCH_WISE, params),
  getTopperAttendanceStudents: (params?: QueryParams) => get(API.ATTENDANCE.TOPPERS_STUDENTS, params),
  getTopperAttendanceRegister: (batchId?: string, params?: QueryParams) =>
    get(API.ATTENDANCE.TOPPERS_REGISTER(batchId), params),
  getTopperAttendanceHistory: (params?: QueryParams) => get(API.ATTENDANCE.TOPPERS_HISTORY, params),

  getTopperResultsSummary: (params?: QueryParams) => get(API.RESULTS_ANALYTICS.TOPPERS_SUMMARY, params),
  getTopperResultsBatchWise: (params?: QueryParams) => get(API.RESULTS_ANALYTICS.TOPPERS_BATCH_WISE, params),
  getTopperResultsSubjectWise: (params?: QueryParams) => get(API.RESULTS_ANALYTICS.TOPPERS_SUBJECT_WISE, params),
  getTopperResultsStudents: (params?: QueryParams) => get(API.RESULTS_ANALYTICS.TOPPERS_STUDENTS, params),
  getTopperResultsAnalytics: (params?: QueryParams) => get(API.RESULTS_ANALYTICS.TOPPERS_ANALYTICS, params),
  getExamTopperResults: (examId: string, params?: QueryParams) =>
    get(API.EXAMS.RESULTS_TOPPERS(examId), params),
};
