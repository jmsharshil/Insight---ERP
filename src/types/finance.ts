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

export interface FinanceParticipant {
  id: number;
  schofee_participant_id: string;
  role: "APPLICANT" | "CO_APPLICANT";
  participant_user_type: string;
  full_name: string;
  mobile_number: string;
  is_verified: boolean;
  verified_at: string | null;
  credit_verified?: boolean;
  credit_request_id?: string;
}

export interface CreditReportRequestResult {
  request_id?: string;
  status: "OTP_REQUIRED" | "PROCESSING" | string;
  otp_required: boolean;
  application_status?: string;
  is_complete?: boolean;
}

export interface CreditReportVerifyResult {
  verified: boolean;
  request_id?: string;
  credit_report_status?: string;
  application_status?: string;
  is_complete: boolean;
}

export interface LoanOTPVerifyResult {
  verified: boolean;
  application_status?: string;
  required_actions_remaining?: number;
  is_complete: boolean;
  credit_report?: {
    request_id?: string;
    status: string;
    otp_required: boolean;
  };
  credit_otp_required?: boolean;
  credit_request_id?: string;
}

export interface FinanceApplication {
  id: number;
  admission_id: number;
  admission_code: string;
  admission_name: string;
  external_student_ref: string;
  external_application_ref: string;
  status:
    | "INITIATED"
    | "DOCUMENTS_UPLOADED"
    | "STUDENT_CREATED"
    | "LOAN_CREATED"
    | "OTP_PENDING"
    | "CREDIT_OTP_PENDING"
    | "VERIFIED"
    | "FAILED";
  schofee_loan_app_id: string;
  number_of_emis: number;
  number_of_advance_emi: number;
  downpayment_amount: string;
  estimated_emi_amount: string;
  last_error_code: string | null;
  last_error_message: string | null;
  participants: FinanceParticipant[];
  created_at: string;
  updated_at: string;
}

export interface FinanceLoanTermsPayload {
  course_id?: string;
  number_of_emis: number;
  number_of_advance_emi: number;
  downpayment_amount: number;
  discount_amount?: number | null;
  discount_percentage?: number | null;
}

export interface ParticipantInfoPayload {
  fullName: string;
  email: string;
  mobileNumber: string;
  pan: string;
  aadhaar: string;
  dateOfBirth?: string; // YYYY-MM-DD or DD/MM/YYYY
  gender?: "M" | "F" | "O" | string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

export interface FinanceKYCData {
  // Student KYC
  studentPan: string;
  studentAadhaar: string;
  studentGender: string;
  studentPanFile?: File | null;
  studentAadhaarFile?: File | null;

  // Borrower / Primary Applicant info
  borrowerType: "student" | "parent";
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  parentDob: string;
  parentGender: string;
  parentPan: string;
  parentAadhaar: string;
  parentPanFile: File | null;
  parentAadhaarFile: File | null;

  // Co-applicant info
  hasCoApplicant: boolean;
  coApplicantName: string;
  coApplicantEmail: string;
  coApplicantPhone: string;
  coApplicantDob: string;
  coApplicantGender: string;
  coApplicantPan: string;
  coApplicantAadhaar: string;
  coApplicantPanFile: File | null;
  coApplicantAadhaarFile: File | null;
}
