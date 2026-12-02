import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import {
  FinanceApplication,
  SchoFeeCourse,
  CreditReportRequestResult,
  CreditReportVerifyResult,
  LoanOTPVerifyResult,
} from "@/types/finance";

const BASE_URL = import.meta.env.VITE_APP_BASE_URL || "";

const getAuthHeaders = (): Record<string, string> => {
  try {
    const raw = localStorage.getItem("Insight_Login_Data");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.access) {
        return { Authorization: `Bearer ${parsed.access}` };
      }
    }
  } catch (err) {
    // ignore json parse errors
  }
  return {};
};

export const financeService = {
  /**
   * Fetch active course mappings and maximum allowable EMI tenures.
   */
  async getCourses(): Promise<SchoFeeCourse[]> {
    const response = await axiosRequest({
      baseURL: BASE_URL,
      method: "GET",
      url: API.FINANCE.COURSES,
      headers: getAuthHeaders(),
    });
    return response?.data?.data || response?.data || [];
  },

  /**
   * Create or resume a SchoFee finance application with multipart KYC files.
   */
  async createApplication(formData: FormData): Promise<FinanceApplication> {
    const response = await axiosRequest({
      baseURL: BASE_URL,
      method: "POST",
      url: API.FINANCE.APPLICATIONS,
      data: formData,
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "multipart/form-data",
      },
    });
    return response?.data?.data || response?.data;
  },

  /**
   * Fetch live application detail and participant statuses.
   */
  async getApplication(id: number | string): Promise<FinanceApplication> {
    const response = await axiosRequest({
      baseURL: BASE_URL,
      method: "GET",
      url: API.FINANCE.APPLICATION_DETAIL(id),
      headers: getAuthHeaders(),
    });
    return response?.data?.data || response?.data;
  },

  /**
   * Send SMS OTP to an applicant or co-applicant.
   */
  async sendParticipantOTP(
    appId: number | string,
    participantId: string
  ): Promise<{ verification_id: string; status: string }> {
    const response = await axiosRequest({
      baseURL: BASE_URL,
      method: "POST",
      url: API.FINANCE.SEND_OTP(appId, participantId),
      headers: getAuthHeaders(),
    });
    return response?.data?.data || response?.data;
  },

  /**
   * Verify participant OTP (Step 5 - Loan Identity Verification).
   * Automatically initiates credit report request on the backend in SchoFee v3.1.
   */
  async verifyParticipantOTP(
    appId: number | string,
    participantId: string,
    otp: string,
    verificationId?: string
  ): Promise<LoanOTPVerifyResult> {
    const response = await axiosRequest({
      baseURL: BASE_URL,
      method: "POST",
      url: API.FINANCE.VERIFY_OTP(appId, participantId),
      data: {
        otp,
        verification_id: verificationId,
      },
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json",
      },
    });
    return response?.data?.data || response?.data;
  },

  /**
   * NEW API 1: Start credit report request for an applicant or co-applicant.
   */
  async requestParticipantCreditReport(
    appId: number | string,
    participantId: string
  ): Promise<CreditReportRequestResult> {
    const response = await axiosRequest({
      baseURL: BASE_URL,
      method: "POST",
      url: API.FINANCE.CREDIT_REPORT_REQUEST(appId, participantId),
      data: {},
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json",
      },
    });
    return response?.data?.data || response?.data;
  },

  /**
   * NEW API 2: Resend credit bureau consent OTP (up to 3 resends allowed).
   */
  async resendParticipantCreditOTP(
    appId: number | string,
    participantId: string,
    requestId?: string
  ): Promise<CreditReportRequestResult> {
    const response = await axiosRequest({
      baseURL: BASE_URL,
      method: "POST",
      url: API.FINANCE.CREDIT_REPORT_RESEND(appId, participantId),
      data: requestId ? { request_id: requestId } : {},
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json",
      },
    });
    return response?.data?.data || response?.data;
  },

  /**
   * NEW API 3: Verify credit bureau consent OTP.
   */
  async verifyParticipantCreditOTP(
    appId: number | string,
    participantId: string,
    otp: string,
    requestId?: string
  ): Promise<CreditReportVerifyResult> {
    const response = await axiosRequest({
      baseURL: BASE_URL,
      method: "POST",
      url: API.FINANCE.CREDIT_REPORT_VERIFY(appId, participantId),
      data: {
        otp,
        ...(requestId ? { request_id: requestId } : {}),
      },
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "application/json",
      },
    });
    return response?.data?.data || response?.data;
  },
};
