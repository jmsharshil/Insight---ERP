import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import type {
  SalesCalendarDateResponse,
  SalesCalendarMonthResponse,
  SalesCalendarQueryParams,
  SalesPlanInventoryStatusResponse,
} from "@/types/salesCalendar";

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

function buildQuery(params?: SalesCalendarQueryParams): string {
  if (!params) return "";
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "all") {
      if (typeof value === "boolean") {
        if (value) qs.set(key, "true");
      } else {
        qs.set(key, String(value));
      }
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : "";
}

/**
 * Fetches monthly and per-date Sales Events Calendar data with role-aware payload scoping.
 */
export const salesCalendarService = {
  async getMonthlyCalendar(
    params?: SalesCalendarQueryParams
  ): Promise<SalesCalendarMonthResponse> {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      url: `${API.SALES.CALENDAR}${buildQuery(params)}`,
      method: "GET",
      headers: { ...getAuthHeaders() },
    });
    return res.data;
  },

  async getDateEvents(
    dateStr: string,
    params?: Omit<SalesCalendarQueryParams, "month" | "year" | "date">
  ): Promise<SalesCalendarDateResponse> {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      url: `${API.SALES.CALENDAR_DATE(dateStr)}${buildQuery(params)}`,
      method: "GET",
      headers: { ...getAuthHeaders() },
    });
    return res.data;
  },

  async updatePlanInventoryStatus(
    planId: string,
    payload: { inventory_status: "ready" | "not_ready"; notes?: string }
  ): Promise<SalesPlanInventoryStatusResponse> {
    const res = await axiosRequest({
      baseURL: BASE_URL,
      url: API.SALES.PLAN_INVENTORY_STATUS(planId),
      method: "PATCH",
      data: payload,
      headers: { ...getAuthHeaders() },
    });
    return res.data;
  },
};
