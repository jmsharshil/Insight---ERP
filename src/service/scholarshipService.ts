import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import type {
  LeadScholarship,
  ScholarshipCriterion,
  ScholarshipListSummary,
} from "@/types/crm";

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

export interface ScholarshipReviewPayload {
  scholarship_1_criteria?: string;
  scholarship_1_amount?: number;
  scholarship_2_criteria?: string;
  scholarship_2_amount?: number;
  student_reference_name?: string;
  review_note?: string;
}

/**
 * Service wrapper for Lead Scholarship criteria, listing, and Super Admin approval APIs.
 */
export const scholarshipService = {
  async getCriteria(): Promise<{ max_selectable: number; data: ScholarshipCriterion[] }> {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      url: API.LEADS.SCHOLARSHIP_CRITERIA,
      method: "GET",
      headers: { ...getAuthHeaders() },
    });
    return {
      max_selectable: res.data?.max_selectable ?? 2,
      data: Array.isArray(res.data?.data) ? res.data.data : [],
    };
  },

  async listScholarships(params?: {
    status?: string;
    lead_id?: string | number;
    search?: string;
  }): Promise<{ summary: ScholarshipListSummary; data: LeadScholarship[] }> {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== "all") qs.set("status", params.status);
    if (params?.lead_id) qs.set("lead_id", String(params.lead_id));
    if (params?.search?.trim()) qs.set("search", params.search.trim());
    const query = qs.toString();

    const res = await axiosRequest({
      baseURL: BASE_URL,
      url: `${API.LEADS.SCHOLARSHIPS}${query ? `?${query}` : ""}`,
      method: "GET",
      headers: { ...getAuthHeaders() },
    });
    const list = Array.isArray(res.data?.data) ? res.data.data : [];
    const summary: ScholarshipListSummary = res.data?.summary || {
      total: list.length,
      pending: list.filter((x: LeadScholarship) => x.status === "pending").length,
      approved: list.filter((x: LeadScholarship) => x.status === "approved").length,
      rejected: list.filter((x: LeadScholarship) => x.status === "rejected").length,
    };
    return { summary, data: list };
  },

  async getScholarship(id: string | number): Promise<LeadScholarship> {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      url: API.LEADS.SCHOLARSHIP_DETAIL(id),
      method: "GET",
      headers: { ...getAuthHeaders() },
    });
    return res.data?.data || res.data;
  },

  async approveScholarship(
    id: string | number,
    payload: ScholarshipReviewPayload
  ): Promise<{ message?: string; data: LeadScholarship }> {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      url: API.LEADS.SCHOLARSHIP_APPROVE(id),
      method: "POST",
      data: payload,
      headers: { ...getAuthHeaders() },
    });
    return { message: res.data?.message, data: res.data?.data || res.data };
  },

  async rejectScholarship(
    id: string | number,
    review_note: string
  ): Promise<{ message?: string; data: LeadScholarship }> {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      url: API.LEADS.SCHOLARSHIP_REJECT(id),
      method: "POST",
      data: { review_note },
      headers: { ...getAuthHeaders() },
    });
    return { message: res.data?.message, data: res.data?.data || res.data };
  },
};
