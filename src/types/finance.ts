export interface SchoFeeCourse {
  id: number;
  schofee_course_id: string;
  schofee_course_name: string;
  schofee_course_code: string;
  schofee_course_fees: string;
  max_emi_months: number;
  local_course_slug: string;
  is_active: boolean;
}

export interface SchoFeeBank {
  institutionID: number;
  displayName: string;
}

export interface FinanceParticipant {
  id: number;
  schofee_participant_id: string;
  role: "APPLICANT" | "CO_APPLICANT" | string;
  participant_user_type: number; // 13 = Applicant, 5 = Co-Applicant
  full_name: string;
  mobile_number: string;
  is_verified: boolean;
  verified_at: string | null;
}

export interface FinanceConsentItem {
  line: string;
  status: boolean;
}

export interface FinanceLoanStructure {
  courseID?: string;
  course?: string;
  agreedFee?: number;
  downPayment?: number;
  emiPlanInMonths?: number;
  emiAmount?: number;
}

export type FinanceResumeStep =
  | "CREATE_STUDENT_AND_KYC"
  | "CREATE_LOAN"
  | "PARTICIPANT_OTP"
  | "CREDIT_REPORT"
  | "CREDIT_REPORT_OTP"
  | "CREDIT_REPORT_POLL"
  | "BANK_STATEMENTS"
  | "BANKING_REPORT_POLL"
  | "OFFER_EVALUATION"
  | "OFFER_EVALUATION_POLL"
  | "SELECT_OFFER_OR_PAY_PROCESSING_FEE"
  | "PAY_PROCESSING_FEE"
  | "SUBMIT_OFFER"
  | "COMPLETED"
  | "REJECTED"
  | string;

export interface SchoFeeMonthPlan {
  id?: string;
  months: number;
  name?: string;
  institute_base_amount?: string | number;
  institute_per_installment_amount?: string | number;
  institute_total_amount?: string | number;
  icsi_fees_amount?: string | number;
  schofee_base_amount?: string | number;
  schofee_processing_fee_percent?: string | number;
  schofee_processing_fee_amount?: string | number;
  schofee_total_amount?: string | number;
  schofee_per_installment_amount?: string | number;
  schofee_course_id?: string | null;
  schofee_course_code?: string | null;
  is_synced?: boolean;
  is_active?: boolean;
}

export interface FinanceBankStatementItem {
  id?: number | string;
  document_id?: string;
  documentId?: string;
  bank_id?: number;
  status?: string;
  file_name?: string;
  filename?: string;
}

export interface FinanceFeeStructureSyncResponse {
  fee_structure_id?: string;
  synced_count?: number;
  month_plans?: SchoFeeMonthPlan[];
  results?: SchoFeeMonthPlan[];
  message?: string;
}

export interface FinanceApplication {
  id: number;
  admission_id: number;
  admission_code?: string;
  admission_name?: string;
  external_student_ref?: string;
  status: string;
  resume_step?: FinanceResumeStep;
  is_completed?: boolean;
  next_action?: string | null;
  rejection_reason?: string | null;
  schofee_student_id: string;
  schofee_loan_app_id?: string | null;
  schofee_course_id?: string | null;
  course_resolution_source?:
    | "fee_structure_month_plan"
    | "course_mapping_tenure"
    | "course_mapping_course"
    | "course_mapping_default"
    | string
    | null;
  matched_month_plan?: SchoFeeMonthPlan | null;
  number_of_emis?: number;
  number_of_advance_emi?: number;
  downpayment_amount?: string | number;
  discount_amount?: string | number;
  estimated_emi_amount?: string | number;
  loan_application_code?: string | null;
  schofee_status?: string | null;
  credit_request_id?: string | null;
  credit_status?: string | null;
  banking_status?: string | null;
  evaluation_status?: string | null;
  selected_offer_id?: string | null;
  processing_fee_status?: string | null;
  processing_fee_url?: string | null;
  submission_id?: string | null;
  submission_status?: string | null;
  bank_statements?: FinanceBankStatementItem[];
  loan_structure?: FinanceLoanStructure | null;
  consent?: {
    consentedAt?: string | null;
    items?: FinanceConsentItem[];
  } | null;
  consents?: FinanceConsentItem[];
  participants: FinanceParticipant[];
  schofee_details?: Record<string, any> | null;
  created_at?: string;
  updated_at?: string;
}

export interface FinanceConsentsResponse {
  loan_application_id: string;
  loan_application_code?: string;
  consented_at: string | null;
  consents: FinanceConsentItem[];
  consent?: {
    consentedAt: string | null;
    items: FinanceConsentItem[];
  };
}

export interface FinanceRequiredAction {
  type: "PARTICIPANT_VERIFICATION" | string;
  status: "PENDING" | "COMPLETED" | string;
  participantId: string;
  participantUserType: number; // 13 = Applicant, 5 = Co-Applicant
}

export interface FinanceRequiredActionsResponse {
  loan_application_id: string;
  items: FinanceRequiredAction[];
  has_pending_actions: boolean;
  message?: string;
}

export interface FinanceParticipantOTPSendResponse {
  verification_id: string;
  status: string;
}

export interface FinanceParticipantOTPVerifyResponse {
  verified: boolean;
  required_actions_remaining: number;
  application_status: string;
}

export interface FinanceCreditReportResponse {
  requestId: string;
  status: "OTP_REQUIRED" | "PROCESSING" | string;
  otpRequired?: boolean;
}

export interface FinanceBankStatementsUploadResponse {
  documentIds: string[];
  status: string;
  bankId: number;
}

export interface FinanceBankStatementValidateResponse {
  status: "VALID" | string;
}

export interface FinanceBankingReportResponse {
  requestId: string;
  status: string;
}

export interface FinanceBankStatementActionResponse {
  documentId: string;
  status: string;
}

export interface FinanceStudentReportItem {
  name: string;
  filePath: string;
  reportType: number; // 1 = Credit Report, 3 = Banking Report, 8 = CAM
}

export interface FinanceReportsResponse {
  studentID: string;
  studentName: string;
  studentCode?: string;
  institute?: string;
  studentReports: FinanceStudentReportItem[];
}

export interface FinanceLoan360Response {
  loanApplicationId: string;
  isCreditReportRequired: boolean;
  isCreditReportFetched: boolean;
  creditReportFetchedTime?: string | null;
  isBankingReportRequired: boolean;
  isBankingReportFetched: boolean;
  bankingReportFetchedTime?: string | null;
  studentDetail?: {
    studentId?: string;
    name?: string;
    loanApplicationCode?: string;
    creditScore?: number | null;
    lastFetchedCreditScore?: number | null;
  };
  loanDetail?: {
    nbfcBankName?: string;
    currentStatus?: string;
    lstLoanTimelineJourney?: any[];
  };
  reports?: Array<{ name: string; reportType: number }>;
}

export interface FinanceCamReadyResponse {
  isProceedForCamReport: boolean;
  reports: Array<{ reportType: string; status: string }>;
}

export interface FinanceOfferEvaluationResponse {
  evaluationId: string;
  status: string;
}

export interface FinanceOfferItem {
  offerId: string;
  nbfcId: string;
  lenderName: string;
  emiAmount: number;
  tenureInMonths: number;
  processingFee: number;
}

export interface FinanceOffersResponse {
  loanApplicationId: string;
  evaluationId?: string;
  evaluationStatus?: string;
  policyEvaluationStatus?: string;
  items: FinanceOfferItem[];
}

export interface FinanceProcessingFeeResponse {
  loanApplicationId: string;
  nbfcId: string;
  amount: number;
  currency: string;
  status: "PAYMENT_REQUIRED" | "PAID" | "NOT_REQUIRED" | string;
  linkId?: string | null;
  shortUrl?: string | null;
  expiresAt?: string | null;
}

export interface FinanceSubmitOfferResponse {
  submissionId: string;
  status: string;
}

export interface FinanceSubmissionStatusResponse {
  submission: {
    submissionId: string;
    status: "SUBMITTED" | "ACCEPTED" | "PENDING" | "FAILED" | string;
    errorCode?: string | null;
  };
  application_status: string;
  is_enrolled: boolean;
  enrolled_at?: string | null;
}

export interface FinanceKYCData {
  studentPan: string;
  studentAadhaar: string;
  studentGender: "M" | "F" | "O";
  studentAadhaarFile: File | null;
  studentPhotoFile: File | null;
  applicantType: "student" | "parent";
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  applicantDob: string;
  applicantGender: "M" | "F" | "O";
  applicantPan: string;
  applicantAadhaar: string;
  applicantPanFile: File | null;
  applicantAadhaarFile: File | null;
  applicantPhotoFile: File | null;
  includeCoApplicant: boolean;
  coApplicantName: string;
  coApplicantEmail: string;
  coApplicantPhone: string;
  coApplicantDob: string;
  coApplicantGender: "M" | "F" | "O";
  coApplicantPan: string;
  coApplicantAadhaar: string;
  coApplicantPanFile: File | null;
  coApplicantAadhaarFile: File | null;
  coApplicantPhotoFile: File | null;
}
