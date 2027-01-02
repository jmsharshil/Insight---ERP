import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import type {
  SchoFeeCourse,
  SchoFeeBank,
  FinanceApplication,
  FinanceConsentsResponse,
  FinanceRequiredActionsResponse,
  FinanceParticipantOTPSendResponse,
  FinanceParticipantOTPVerifyResponse,
  FinanceCreditReportResponse,
  FinanceBankStatementsUploadResponse,
  FinanceBankStatementValidateResponse,
  FinanceBankingReportResponse,
  FinanceBankStatementActionResponse,
  FinanceReportsResponse,
  FinanceLoan360Response,
  FinanceCamReadyResponse,
  FinanceOfferEvaluationResponse,
  FinanceOffersResponse,
  FinanceProcessingFeeResponse,
  FinanceSubmitOfferResponse,
  FinanceSubmissionStatusResponse,
  FinanceFeeStructureSyncResponse,
} from "@/types/finance";

const BASE_URL = import.meta.env.VITE_APP_BASE_URL || "";

function getOptionalAuthHeaders(): Record<string, string> {
  try {
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

async function requestFinance<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  endPoint: string,
  data?: unknown,
  isMultipart = false
): Promise<T> {
  const headers: Record<string, string> = {
    ...getOptionalAuthHeaders(),
  };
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
  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data as T;
  }
  return payload as T;
}

export function extractFinanceError(err: any, fallback = "Finance request failed"): string {
  const data = err?.response?.data;
  if (data?.message) return String(data.message);
  if (data?.error) return String(data.error);
  if (data?.detail) return String(data.detail);
  if (data?.errors && typeof data.errors === "object") {
    const first = Object.values(data.errors).flat().find(Boolean);
    if (first) return String(first);
  }
  return err?.message || fallback;
}

export const financeService = {
  // Step 0: Catalogs
  async getCourses(): Promise<SchoFeeCourse[]> {
    const data = await requestFinance<SchoFeeCourse[]>("GET", API.FINANCE.COURSES);
    return Array.isArray(data) ? data : [];
  },

  async getBanks(): Promise<SchoFeeBank[]> {
    const data = await requestFinance<SchoFeeBank[]>("GET", API.FINANCE.BANKS);
    return Array.isArray(data) ? data : [];
  },

  // Step 2: Create Student & Upload KYC Documents
  createStudent(formData: FormData): Promise<FinanceApplication> {
    return requestFinance<FinanceApplication>("POST", API.FINANCE.STUDENTS, formData, true);
  },

  // Step 3: Create Loan Application
  createLoanApplication(payload: {
    admission_id: number | string;
    schofee_student_id: string;
    number_of_emis: number;
    number_of_advance_emi?: number;
    downpayment_amount?: string | number;
    discount_amount?: string | number;
  }): Promise<FinanceApplication> {
    return requestFinance<FinanceApplication>("POST", API.FINANCE.LOANS, payload);
  },

  // Step 4: Details, Consents & Required Actions
  getApplication(pk: string | number): Promise<FinanceApplication> {
    return requestFinance<FinanceApplication>("GET", API.FINANCE.APPLICATION_DETAIL(pk));
  },

  getConsents(pk: string | number): Promise<FinanceConsentsResponse> {
    return requestFinance<FinanceConsentsResponse>("GET", API.FINANCE.CONSENTS(pk));
  },

  getRequiredActions(pk: string | number): Promise<FinanceRequiredActionsResponse> {
    return requestFinance<FinanceRequiredActionsResponse>("GET", API.FINANCE.REQUIRED_ACTIONS(pk));
  },

  // Step 5: Participant OTP Send & Verify
  sendParticipantOTP(
    pk: string | number,
    participantId: string
  ): Promise<FinanceParticipantOTPSendResponse> {
    return requestFinance<FinanceParticipantOTPSendResponse>(
      "POST",
      API.FINANCE.PARTICIPANT_OTP_SEND(pk, participantId),
      {}
    );
  },

  verifyParticipantOTP(
    pk: string | number,
    participantId: string,
    payload: { otp: string; verification_id?: string }
  ): Promise<FinanceParticipantOTPVerifyResponse> {
    return requestFinance<FinanceParticipantOTPVerifyResponse>(
      "POST",
      API.FINANCE.PARTICIPANT_OTP_VERIFY(pk, participantId),
      payload
    );
  },

  // Step 6: Credit Report & Bureau OTP
  requestCreditReport(
    pk: string | number,
    participantId?: string
  ): Promise<FinanceCreditReportResponse> {
    return requestFinance<FinanceCreditReportResponse>(
      "POST",
      API.FINANCE.CREDIT_REPORT(pk),
      participantId ? { participant_id: participantId } : {}
    );
  },

  resendCreditReportOTP(
    pk: string | number,
    requestId?: string
  ): Promise<FinanceCreditReportResponse> {
    return requestFinance<FinanceCreditReportResponse>(
      "POST",
      API.FINANCE.CREDIT_REPORT_OTP_RESEND(pk),
      requestId ? { request_id: requestId } : {}
    );
  },

  verifyCreditReportOTP(
    pk: string | number,
    payload: { otp: string; request_id?: string }
  ): Promise<FinanceCreditReportResponse> {
    return requestFinance<FinanceCreditReportResponse>(
      "POST",
      API.FINANCE.CREDIT_REPORT_OTP_VERIFY(pk),
      payload
    );
  },

  // Step 7: Bank Statements & Banking Report
  uploadBankStatements(
    pk: string | number,
    formData: FormData
  ): Promise<FinanceBankStatementsUploadResponse> {
    return requestFinance<FinanceBankStatementsUploadResponse>(
      "POST",
      API.FINANCE.BANK_STATEMENTS(pk),
      formData,
      true
    );
  },

  validateBankStatements(
    pk: string | number,
    payload?: { bank_id?: number; document_ids?: string[] }
  ): Promise<FinanceBankStatementValidateResponse> {
    return requestFinance<FinanceBankStatementValidateResponse>(
      "POST",
      API.FINANCE.BANK_STATEMENTS_VALIDATE(pk),
      payload || {}
    );
  },

  requestBankingReport(
    pk: string | number,
    payload?: { bank_id?: number; document_ids?: string[] }
  ): Promise<FinanceBankingReportResponse> {
    return requestFinance<FinanceBankingReportResponse>(
      "POST",
      API.FINANCE.BANKING_REPORT(pk),
      payload || {}
    );
  },

  deleteBankStatement(
    pk: string | number,
    documentId: string
  ): Promise<FinanceBankStatementActionResponse> {
    return requestFinance<FinanceBankStatementActionResponse>(
      "POST",
      API.FINANCE.BANK_STATEMENT_DELETE(pk, documentId),
      {}
    );
  },

  reuploadBankStatement(
    pk: string | number,
    documentId: string,
    formData: FormData
  ): Promise<FinanceBankStatementActionResponse> {
    return requestFinance<FinanceBankStatementActionResponse>(
      "POST",
      API.FINANCE.BANK_STATEMENT_REUPLOAD(pk, documentId),
      formData,
      true
    );
  },

  // Step 8: Reports, Loan 360 & CAM Readiness
  getReports(pk: string | number): Promise<FinanceReportsResponse> {
    return requestFinance<FinanceReportsResponse>("GET", API.FINANCE.REPORTS(pk));
  },

  getLoan360(pk: string | number): Promise<FinanceLoan360Response> {
    return requestFinance<FinanceLoan360Response>("GET", API.FINANCE.LOAN_360(pk));
  },

  getCamReady(pk: string | number): Promise<FinanceCamReadyResponse> {
    return requestFinance<FinanceCamReadyResponse>("GET", API.FINANCE.CAM_READY(pk));
  },

  // Step 9: Offer Evaluation & Offers
  triggerOfferEvaluation(pk: string | number): Promise<FinanceOfferEvaluationResponse> {
    return requestFinance<FinanceOfferEvaluationResponse>(
      "POST",
      API.FINANCE.OFFER_EVALUATIONS(pk),
      {}
    );
  },

  getOffers(pk: string | number): Promise<FinanceOffersResponse> {
    return requestFinance<FinanceOffersResponse>("GET", API.FINANCE.OFFERS(pk));
  },

  // Step 10: Processing Fee Payment Link
  payProcessingFee(
    pk: string | number,
    nbfcId: string
  ): Promise<FinanceProcessingFeeResponse> {
    return requestFinance<FinanceProcessingFeeResponse>(
      "POST",
      API.FINANCE.NBFC_PAY_PROCESSING_FEE(pk, nbfcId),
      {}
    );
  },

  // Step 11: Final Submission & Poll Status
  submitOffer(pk: string | number, offerId: string): Promise<FinanceSubmitOfferResponse> {
    return requestFinance<FinanceSubmitOfferResponse>(
      "POST",
      API.FINANCE.SUBMIT(pk),
      { offer_id: offerId }
    );
  },

  getSubmissionStatus(
    pk: string | number,
    submissionId: string
  ): Promise<FinanceSubmissionStatusResponse> {
    return requestFinance<FinanceSubmissionStatusResponse>(
      "GET",
      API.FINANCE.SUBMISSION_STATUS(pk, submissionId)
    );
  },

  // FeeStructure Month-Wise SchoFee Course Sync
  getFeeStructureSchoFeePlans(
    feeStructureId: string | number
  ): Promise<FinanceFeeStructureSyncResponse> {
    return requestFinance<FinanceFeeStructureSyncResponse>(
      "GET",
      API.FEES.STRUCTURE_SYNC_SCHOFEE_COURSES(feeStructureId)
    );
  },

  syncFeeStructureSchoFeeCourses(
    feeStructureId: string | number
  ): Promise<FinanceFeeStructureSyncResponse> {
    return requestFinance<FinanceFeeStructureSyncResponse>(
      "POST",
      API.FEES.STRUCTURE_SYNC_SCHOFEE_COURSES(feeStructureId),
      {}
    );
  },
};
