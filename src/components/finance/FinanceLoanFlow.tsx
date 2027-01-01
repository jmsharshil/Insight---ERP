import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Landmark,
  ShieldCheck,
  KeyRound,
  FileSearch,
  Building2,
  Award,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Upload,
  Trash2,
  ExternalLink,
  AlertCircle,
  Clock,
  CreditCard,
  ArrowRight,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FinanceKYCSection } from "@/components/finance/FinanceKYCSection";
import { FinanceLoanConfigCard } from "@/components/finance/FinanceLoanConfigCard";
import { financeService, extractFinanceError } from "@/service/financeService";
import type {
  FinanceApplication,
  FinanceKYCData,
  FinanceConsentItem,
  FinanceRequiredAction,  FinanceCreditReportResponse,
  SchoFeeBank,
  FinanceLoan360Response,
  FinanceCamReadyResponse,
  FinanceReportsResponse,
  FinanceOffersResponse,
  FinanceOfferItem,
  FinanceProcessingFeeResponse,
  FinanceSubmissionStatusResponse,
  SchoFeeMonthPlan,
} from "@/types/finance";
import { useToast } from "@/hooks/useToast";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  type FieldErrors,
  sanitizeDigits,
  validateRequired,
  validateEmail,
  validatePhone,
  validatePan,
  validateAadhaar,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";

type FlowStage = "kyc" | "loan" | "otp" | "credit" | "banking" | "reports_offers" | "submit";

function resolveStageFromApplication(app: FinanceApplication | null): FlowStage {
  if (!app) return "kyc";
  switch (app.resume_step) {
    case "CREATE_STUDENT_AND_KYC":
      return "kyc";
    case "CREATE_LOAN":
      return "loan";
    case "PARTICIPANT_OTP":
      return "otp";
    case "CREDIT_REPORT":
    case "CREDIT_REPORT_OTP":
    case "CREDIT_REPORT_POLL":
      return "credit";
    case "BANK_STATEMENTS":
    case "BANKING_REPORT_POLL":
      return "banking";
    case "OFFER_EVALUATION":
    case "OFFER_EVALUATION_POLL":
    case "SELECT_OFFER_OR_PAY_PROCESSING_FEE":
      return "reports_offers";
    case "PAY_PROCESSING_FEE":
    case "SUBMIT_OFFER":
    case "COMPLETED":
      return "submit";
    default:
      break;
  }

  if (!app.schofee_student_id) return "kyc";
  if (!app.schofee_loan_app_id) return "loan";
  const s = (app.status || "").toUpperCase();
  if (s === "ENROLLED" || s === "SUBMITTED" || s === "PAYMENT_PAID" || s === "PAYMENT_PENDING") {
    return "submit";
  }
  if (s === "OFFERS_READY" || s === "EVALUATION_PROCESSING" || s === "BANKING_READY") {
    return "reports_offers";
  }
  if (s === "BANKING_PROCESSING" || s === "CREDIT_READY") return "banking";
  if (s === "CREDIT_PROCESSING" || s === "OTP_VERIFIED") return "credit";
  return "otp";
}

const STAGES: Array<{ id: FlowStage; label: string; short: string }> = [
  { id: "kyc", label: "Student & KYC", short: "1. KYC" },
  { id: "loan", label: "Loan Application", short: "2. Loan" },
  { id: "otp", label: "Consents & OTP", short: "3. OTP" },
  { id: "credit", label: "Credit Report", short: "4. Credit" },
  { id: "banking", label: "Bank Statement", short: "5. Banking" },
  { id: "reports_offers", label: "CAM & Offers", short: "6. Offers" },
  { id: "submit", label: "Fee & Submit", short: "7. Submit" },
];

interface FinanceLoanFlowProps {
  admissionId: string;
  formData: any;
  tenureMonths: number;
  advanceEmis: number;
  downPayment: number;
  discountAmount?: number;
  onTenureChange?: (months: number) => void;
  onAdvanceEmisChange?: (count: number) => void;
  onDownPaymentChange?: (amount: number) => void;
  onDiscountAmountChange?: (amount: number) => void;
  totalCourseFees?: number;
  maxTenureMonths?: number;
  schofeeMonthPlans?: SchoFeeMonthPlan[];
  existingStudentAadhaarFile?: File | null;
  existingStudentPanFile?: File | null;
  existingStudentPhotoFile?: File | null;
  existingDocs?: Record<string, string | null>;
  kycData: FinanceKYCData;
  onKycChange: (updates: Partial<FinanceKYCData>) => void;
  application: FinanceApplication | null;
  onApplicationChange: (app: FinanceApplication | null) => void;
  onBackToCourse: () => void;
  onEnrolled: (submission: FinanceSubmissionStatusResponse, app: FinanceApplication | null) => void;
  onNextDocuments: () => void;
  selectedOffer: FinanceOfferItem | null;
  onSelectedOfferChange: (offer: FinanceOfferItem | null) => void;
}

export const FinanceLoanFlow: React.FC<FinanceLoanFlowProps> = ({
  admissionId,
  formData,
  tenureMonths,
  advanceEmis,
  downPayment,
  discountAmount = 0,
  onTenureChange,
  onAdvanceEmisChange,
  onDownPaymentChange,
  onDiscountAmountChange,
  totalCourseFees = 0,
  maxTenureMonths = 24,
  schofeeMonthPlans = [],
  existingStudentAadhaarFile,
  existingStudentPanFile,
  existingStudentPhotoFile,
  existingDocs,
  kycData,
  onKycChange,
  application,
  onApplicationChange,
  onBackToCourse,
  onEnrolled,
  onNextDocuments,
  selectedOffer,
  onSelectedOfferChange,
}) => {
  const toast = useToast();

  // Derive starting stage from restored application resume_step / status
  const [stage, setStage] = useState<FlowStage>(() => resolveStageFromApplication(application));
  const [lastSyncedResumeKey, setLastSyncedResumeKey] = useState<string>("");
  const [busy, setBusy] = useState(false);

  // Use internal finance app ID, admissionId, or schofee_loan_app_id as <pk>
  const appPk = application?.id || admissionId || application?.schofee_loan_app_id || "";

  // Stage 2: Consents & Participant OTP state
  const [consents, setConsents] = useState<FinanceConsentItem[]>(application?.consents || []);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [requiredActions, setRequiredActions] = useState<FinanceRequiredAction[]>([]);
  const [otpVerificationIds, setOtpVerificationIds] = useState<Record<string, string>>({});
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpBusyParticipant, setOtpBusyParticipant] = useState<string | null>(null);

  // Stage 3: Credit Report & Bureau OTP state
  const [creditParticipantId, setCreditParticipantId] = useState<string>("");
  const [creditRes, setCreditRes] = useState<FinanceCreditReportResponse | null>(null);
  const [bureauOtp, setBureauOtp] = useState("");
  const [bureauResendCount, setBureauResendCount] = useState(0);
  const [bureauAttempts, setBureauAttempts] = useState(0);

  // Stage 4: Bank Statements & Banking Report state
  const [banks, setBanks] = useState<SchoFeeBank[]>([]);
  const [banksLoading, setBanksLoading] = useState(false);
  const [selectedBankId, setSelectedBankId] = useState<string>("");
  const [statementFiles, setStatementFiles] = useState<File[]>([]);
  const [statementPassword, setStatementPassword] = useState("");
  const [uploadedDocIds, setUploadedDocIds] = useState<string[]>([]);
  const [statementValidated, setStatementValidated] = useState(false);
  const [bankingReportStatus, setBankingReportStatus] = useState<string | null>(null);
  const [reuploadDocId, setReuploadDocId] = useState<string | null>(null);

  // Stage 5: Reports, Loan 360, CAM Check & Offers state
  const [loan360, setLoan360] = useState<FinanceLoan360Response | null>(null);
  const [camReady, setCamReady] = useState<FinanceCamReadyResponse | null>(null);
  const [reports, setReports] = useState<FinanceReportsResponse | null>(null);
  const [offersData, setOffersData] = useState<FinanceOffersResponse | null>(null);
  const [evaluatingOffers, setEvaluatingOffers] = useState(false);

  // Stage 6: Processing Fee & Final Submission state
  const [processingFee, setProcessingFee] = useState<FinanceProcessingFeeResponse | null>(null);
  const [submissionId, setSubmissionId] = useState<string | null>(null);
  const [submissionStatus, setSubmissionStatus] = useState<FinanceSubmissionStatusResponse | null>(null);

  // Validation error states across loan stages
  const [kycErrors, setKycErrors] = useState<FieldErrors<string>>({});
  const [otpErrors, setOtpErrors] = useState<Record<string, string | undefined>>({});
  const [bureauOtpError, setBureauOtpError] = useState<string | undefined>(undefined);
  const [bankingErrors, setBankingErrors] = useState<FieldErrors<"selectedBankId" | "statementFiles">>({});

  // Keep credit participant defaulted to primary applicant
  useEffect(() => {
    if (!creditParticipantId && application?.participants?.length) {
      const applicant =
        application.participants.find((p) => p.participant_user_type === 13 || p.role === "APPLICANT") ||
        application.participants[0];
      if (applicant?.schofee_participant_id) {
        setCreditParticipantId(applicant.schofee_participant_id);
      }
    }
  }, [application?.participants, creditParticipantId]);

  /* ── Stage A: Validate KYC ── */
  const validateKYC = (): boolean => {
    const rawErrors: FieldErrors<string> = {
      studentPan: validatePan(kycData.studentPan, false, "Student PAN"),
      studentAadhaar: validateAadhaar(kycData.studentAadhaar, true, "Student Aadhaar"),
      studentAadhaarFile:
        !kycData.studentAadhaarFile && !existingStudentAadhaarFile && !existingDocs?.doc_id_card
          ? "Please upload Student Aadhaar document."
          : undefined,
      applicantName: validateRequired(kycData.applicantName, "Applicant full name"),
      applicantPhone: validatePhone(kycData.applicantPhone, true, "Applicant mobile number"),
      applicantEmail: validateEmail(kycData.applicantEmail, false, "Applicant email"),
      applicantPan: validatePan(kycData.applicantPan, true, "Applicant PAN"),
      applicantAadhaar: validateAadhaar(kycData.applicantAadhaar, true, "Applicant Aadhaar"),
      applicantPanFile: !kycData.applicantPanFile
        ? "Please upload Applicant PAN document."
        : undefined,
      applicantAadhaarFile: !kycData.applicantAadhaarFile
        ? "Please upload Applicant Aadhaar document."
        : undefined,
    };

    const errors = cleanErrors(rawErrors);
    if (hasErrors(errors)) {
      setKycErrors(errors);
      toast.error(firstError(errors) || "Please fix the KYC errors before submitting.");
      return false;
    }
    setKycErrors({});
    return true;
  };

  /* ── Stage 1: Create Student & Upload KYC (Step 2) ── */
  const handleCreateStudent = async () => {
    if (application?.schofee_student_id) {
      setStage("loan");
      return;
    }
    if (!validateKYC()) return;
    try {
      setBusy(true);
      const fd = new FormData();
      fd.append("admission_id", String(admissionId));
      fd.append("include_co_applicant", "false");
      if (kycData.studentPan.trim()) {
        fd.append("student_pan", kycData.studentPan.trim().toUpperCase());
      }
      fd.append("aadhaar", kycData.studentAadhaar);

      const sAadhaar = kycData.studentAadhaarFile || existingStudentAadhaarFile;
      const sPhoto = kycData.studentPhotoFile || existingStudentPhotoFile;
      if (sAadhaar) fd.append("file_student_aadhaar", sAadhaar);
      if (sPhoto) fd.append("file_student_photo", sPhoto);

      fd.append(
        "applicant_info",
        JSON.stringify({
          fullName: kycData.applicantName.trim(),
          email: kycData.applicantEmail || formData.email_parent || formData.email || "",
          mobileNumber: kycData.applicantPhone,
          pan: kycData.applicantPan.toUpperCase(),
          aadhaar: kycData.applicantAadhaar,
          ...(kycData.applicantDob ? { dateOfBirth: kycData.applicantDob } : {}),
          gender: kycData.applicantGender || "M",
        })
      );
      if (kycData.applicantPanFile) fd.append("file_applicant_pan", kycData.applicantPanFile);
      if (kycData.applicantAadhaarFile) fd.append("file_applicant_aadhaar", kycData.applicantAadhaarFile);
      if (kycData.applicantPhotoFile) fd.append("file_applicant_photo", kycData.applicantPhotoFile);

      const createdApp = await financeService.createStudent(fd);
      onApplicationChange({
        ...createdApp,
        resume_step: createdApp.schofee_loan_app_id ? createdApp.resume_step : "CREATE_LOAN",
      });
      toast.success("Student created & KYC uploaded in SchoFee.");
      setStage(createdApp.schofee_loan_app_id ? "otp" : "loan");
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to onboard student in SchoFee."));
    } finally {
      setBusy(false);
    }
  };

  /* ── Stage 2: Create Loan Application (Step 3) ── */
  const handleCreateLoanApplication = async () => {
    if (application?.schofee_loan_app_id) {
      setStage("otp");
      return;
    }
    if (!application?.schofee_student_id) {
      toast.error("Please complete student creation & KYC first.");
      setStage("kyc");
      return;
    }
    const activeMonthPlans = (schofeeMonthPlans || []).filter(
      (p) => p && Number(p.months) > 0 && p.is_active !== false
    );
    const chosenMonths =
      activeMonthPlans.length > 0 &&
      !activeMonthPlans.some((p) => Number(p.months) === Number(tenureMonths))
        ? Number(activeMonthPlans[0].months)
        : Number(tenureMonths || 12);
    const parseNumericAdmissionId = (val: unknown): number | null => {
      if (typeof val === "number" && Number.isInteger(val) && val > 0) return val;
      if (typeof val === "string") {
        const trimmed = val.trim();
        if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
        const codeMatch = trimmed.match(/(\d+)$/);
        if (codeMatch) return parseInt(codeMatch[1], 10);
      }
      return null;
    };
    const numericAdmissionId =
      parseNumericAdmissionId(application?.admission_id) ??
      parseNumericAdmissionId(formData?.admission_id) ??
      parseNumericAdmissionId(formData?.id) ??
      parseNumericAdmissionId(admissionId);

    if (!numericAdmissionId) {
      toast.error("A valid numeric Admission ID is required to create the loan application.");
      return;
    }

    try {
      setBusy(true);
      const loanApp = await financeService.createLoanApplication({
        admission_id: numericAdmissionId,
        schofee_student_id: application.schofee_student_id,
        number_of_emis: chosenMonths,
        number_of_advance_emi: advanceEmis || 0,
        downpayment_amount: Number(downPayment || 0).toFixed(2),
        discount_amount: Number(discountAmount || 0).toFixed(2),
      });
      onApplicationChange(loanApp);
      if (Array.isArray(loanApp.consents)) setConsents(loanApp.consents);
      toast.success("Loan application created in SchoFee!");
      setStage("otp");
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to create loan application."));
    } finally {
      setBusy(false);
    }
  };

  /* ── Stage B: Load Consents & Required Actions (Step 4) ── */
  const fetchConsentsAndActions = useCallback(async () => {
    if (!appPk || !application?.schofee_loan_app_id) return;
    try {
      const [consentsRes, actionsRes] = await Promise.all([
        financeService.getConsents(appPk).catch(() => null),
        financeService.getRequiredActions(appPk).catch(() => null),
      ]);
      if (consentsRes?.consents) setConsents(consentsRes.consents);
      if (consentsRes?.consented_at) setConsentAccepted(true);
      if (actionsRes?.items) {
        setRequiredActions(actionsRes.items);
        if (
          !actionsRes.has_pending_actions &&
          actionsRes.items.length === 0 &&
          application &&
          application.status !== "OTP_VERIFIED" &&
          application.status !== "ENROLLED"
        ) {
          onApplicationChange({
            ...application,
            status: "OTP_VERIFIED",
            resume_step: "CREDIT_REPORT",
            next_action: undefined,
          });
        }
      }
    } catch (err) {
      console.error("Failed to fetch consents/required actions", err);
    }
  }, [appPk, application, onApplicationChange]);

  useEffect(() => {
    if (stage === "otp" && application?.schofee_loan_app_id) {
      fetchConsentsAndActions();
    }
  }, [stage, application?.schofee_loan_app_id, fetchConsentsAndActions]);

  const handleSendParticipantOTP = async (participantId: string) => {
    if (!consentAccepted && consents.length > 0) {
      const msg = "Please accept the SchoFee Terms & Conditions consent first.";
      setOtpErrors((prev) => ({ ...prev, consent: msg }));
      toast.error(msg);
      return;
    }
    setOtpErrors((prev) => ({ ...prev, consent: undefined }));
    try {
      setOtpBusyParticipant(participantId);
      const res = await financeService.sendParticipantOTP(appPk, participantId);
      if (res?.verification_id) {
        setOtpVerificationIds((prev) => ({ ...prev, [participantId]: res.verification_id }));
      }
      toast.success("OTP sent to participant mobile number.");
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to send participant OTP."));
    } finally {
      setOtpBusyParticipant(null);
    }
  };

  const handleVerifyParticipantOTP = async (participantId: string) => {
    const code = (otpInputs[participantId] || "").trim();
    if (!code || code.length < 4) {
      const msg = !code
        ? "Please enter the OTP received by the participant."
        : "OTP must be at least 4 digits.";
      setOtpErrors((prev) => ({ ...prev, [participantId]: msg }));
      toast.error(msg);
      return;
    }
    setOtpErrors((prev) => ({ ...prev, [participantId]: undefined }));
    try {
      setOtpBusyParticipant(participantId);
      const res = await financeService.verifyParticipantOTP(appPk, participantId, {
        otp: code,
        ...(otpVerificationIds[participantId] ? { verification_id: otpVerificationIds[participantId] } : {}),
      });
      toast.success("Participant OTP verified!");
      if (application) {
        onApplicationChange({
          ...application,
          status: res?.application_status || application.status,
          ...(res?.required_actions_remaining === 0
            ? { resume_step: "CREDIT_REPORT", next_action: undefined }
            : {}),
          participants: application.participants.map((p) =>
            p.schofee_participant_id === participantId ? { ...p, is_verified: true } : p
          ),
        });
      }
      await fetchConsentsAndActions();
      if (res?.required_actions_remaining === 0) {
        setStage("credit");
      }
    } catch (err) {
      toast.error(extractFinanceError(err, "Invalid participant OTP."));
    } finally {
      setOtpBusyParticipant(null);
    }
  };

  /* ── Stage C: Credit Report & Bureau OTP (Step 6) ── */
  const handleRequestCreditReport = async () => {
    try {
      setBusy(true);
      const res = await financeService.requestCreditReport(appPk, creditParticipantId || undefined);
      setCreditRes(res);
      setBureauOtp("");
      setBureauResendCount(0);
      setBureauAttempts(0);
      if (res?.otpRequired) {
        toast.info("Bureau OTP sent. Enter OTP to authorize credit report.");
      } else {
        toast.success("Credit report requested and processing.");
      }
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to request credit report."));
    } finally {
      setBusy(false);
    }
  };

  const handleResendBureauOTP = async () => {
    if (bureauResendCount >= 3) {
      toast.error("Maximum 3 Bureau OTP resends reached.");
      return;
    }
    try {
      setBusy(true);
      const res = await financeService.resendCreditReportOTP(appPk, creditRes?.requestId);
      setCreditRes(res);
      setBureauResendCount((c) => c + 1);
      toast.success("Credit Bureau OTP resent.");
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to resend Bureau OTP."));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyBureauOTP = async () => {
    const code = bureauOtp.trim();
    if (!code || code.length < 4) {
      const msg = !code ? "Enter the Bureau OTP." : "Bureau OTP must be at least 4 digits.";
      setBureauOtpError(msg);
      toast.error(msg);
      return;
    }
    setBureauOtpError(undefined);
    if (bureauAttempts >= 5) {
      toast.error("Maximum 5 Bureau OTP attempts reached.");
      return;
    }
    try {
      setBusy(true);
      const res = await financeService.verifyCreditReportOTP(appPk, {
        otp: bureauOtp.trim(),
        ...(creditRes?.requestId ? { request_id: creditRes.requestId } : {}),
      });
      setCreditRes(res);
      toast.success("Bureau OTP verified. Credit report is processing!");
      setStage("banking");
    } catch (err) {
      setBureauAttempts((a) => a + 1);
      toast.error(extractFinanceError(err, "Invalid Bureau OTP."));
    } finally {
      setBusy(false);
    }
  };

  /* ── Stage D: Banks & Bank Statements (Step 7) ── */
  useEffect(() => {
    if (stage === "banking" && banks.length === 0) {
      setBanksLoading(true);
      financeService
        .getBanks()
        .then((list) => setBanks(list))
        .catch((err) => toast.error(extractFinanceError(err, "Failed to load supported banks.")))
        .finally(() => setBanksLoading(false));
    }
  }, [stage, banks.length, toast]);

  const handleUploadBankStatements = async () => {
    const hasNonPdf = statementFiles.some((f) => !f.name.toLowerCase().endsWith(".pdf"));
    const errors = cleanErrors<"selectedBankId" | "statementFiles">({
      selectedBankId: validateRequired(selectedBankId, "Bank"),
      statementFiles:
        statementFiles.length === 0
          ? "Please attach at least one PDF bank statement."
          : hasNonPdf
            ? "Only PDF files are allowed for bank statements."
            : undefined,
    });
    if (hasErrors(errors)) {
      setBankingErrors(errors);
      toast.error(firstError(errors) || "Please fix the errors before uploading.");
      return;
    }
    setBankingErrors({});
    try {
      setBusy(true);
      const fd = new FormData();
      fd.append("bank_id", selectedBankId);
      statementFiles.forEach((f) => fd.append("files", f));
      if (statementPassword.trim()) {
        fd.append("password", statementPassword.trim());
      }
      const res = await financeService.uploadBankStatements(appPk, fd);
      setUploadedDocIds(res?.documentIds || []);
      setStatementValidated(false);
      setStatementFiles([]);
      toast.success("Bank statement(s) uploaded. Validate them next.");
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to upload bank statement(s)."));
    } finally {
      setBusy(false);
    }
  };

  const handleValidateBankStatements = async () => {
    try {
      setBusy(true);
      const res = await financeService.validateBankStatements(appPk, {
        ...(selectedBankId ? { bank_id: Number(selectedBankId) } : {}),
        ...(uploadedDocIds.length > 0 ? { document_ids: uploadedDocIds } : {}),
      });
      if (res?.status === "VALID") {
        setStatementValidated(true);
        toast.success("Bank statements validated successfully!");
      } else {
        toast.info(`Validation status: ${res?.status || "Checked"}`);
      }
    } catch (err) {
      toast.error(extractFinanceError(err, "Bank statement validation failed. Delete or reupload if needed."));
    } finally {
      setBusy(false);
    }
  };

  const handleRequestBankingReport = async () => {
    try {
      setBusy(true);
      const res = await financeService.requestBankingReport(appPk, {
        ...(selectedBankId ? { bank_id: Number(selectedBankId) } : {}),
        ...(uploadedDocIds.length > 0 ? { document_ids: uploadedDocIds } : {}),
      });
      setBankingReportStatus(res?.status || "PROCESSING");
      toast.success("Banking report requested! Checking readiness & offers.");
      setStage("reports_offers");
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to request banking report."));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteBankStatement = async (docId: string) => {
    try {
      setBusy(true);
      await financeService.deleteBankStatement(appPk, docId);
      setUploadedDocIds((prev) => prev.filter((id) => id !== docId));
      setStatementValidated(false);
      toast.success("Bank statement deleted.");
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to delete bank statement."));
    } finally {
      setBusy(false);
    }
  };

  const handleReuploadBankStatement = async (docId: string, file: File) => {
    try {
      setReuploadDocId(docId);
      const fd = new FormData();
      fd.append("file", file);
      if (statementPassword.trim()) fd.append("password", statementPassword.trim());
      await financeService.reuploadBankStatement(appPk, docId, fd);
      setStatementValidated(false);
      toast.success("Bank statement replaced. Please re-validate.");
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to replace bank statement."));
    } finally {
      setReuploadDocId(null);
    }
  };

  /* ── Stage E: Reports, Loan 360, CAM Check & Offers (Steps 8–9) ── */
  const fetchAssessmentAndOffers = useCallback(async () => {
    if (!appPk || !application?.schofee_loan_app_id) return;
    try {
      const [l360, cam, rpts, offs] = await Promise.all([
        financeService.getLoan360(appPk).catch(() => null),
        financeService.getCamReady(appPk).catch(() => null),
        financeService.getReports(appPk).catch(() => null),
        financeService.getOffers(appPk).catch(() => null),
      ]);
      if (l360) setLoan360(l360);
      if (cam) setCamReady(cam);
      if (rpts) setReports(rpts);
      if (offs) {
        setOffersData(offs);
        if (
          offs.evaluationStatus === "READY" ||
          offs.evaluationStatus === "FAILED" ||
          offs.policyEvaluationStatus === "REJECTED"
        ) {
          setEvaluatingOffers(false);
        }
      }
    } catch (err) {
      console.error("Failed to load Loan 360 / CAM / offers", err);
    }
  }, [appPk, application?.schofee_loan_app_id]);

  useEffect(() => {
    if (stage !== "reports_offers") return;
    fetchAssessmentAndOffers();
    const shouldPoll =
      !camReady?.isProceedForCamReport ||
      (evaluatingOffers && offersData?.evaluationStatus !== "READY");
    if (!shouldPoll) return;
    const id = setInterval(fetchAssessmentAndOffers, 5000);
    return () => clearInterval(id);
  }, [
    stage,
    camReady?.isProceedForCamReport,
    evaluatingOffers,
    offersData?.evaluationStatus,
    fetchAssessmentAndOffers,
  ]);

  const handleEvaluateOffers = async () => {
    try {
      setEvaluatingOffers(true);
      await financeService.triggerOfferEvaluation(appPk);
      toast.info("Offer evaluation initiated. Fetching eligible NBFC offers...");
      const offs = await financeService.getOffers(appPk).catch(() => null);
      if (offs) setOffersData(offs);
    } catch (err) {
      setEvaluatingOffers(false);
      toast.error(extractFinanceError(err, "Failed to initiate offer evaluation."));
    }
  };

  /* ── Stage F: Processing Fee & Final Submission (Steps 10–11) ── */
  const handleSelectOfferAndCheckFee = async (offer: FinanceOfferItem) => {
    onSelectedOfferChange(offer);
    try {
      setBusy(true);
      const feeRes = await financeService.payProcessingFee(appPk, offer.nbfcId);
      setProcessingFee(feeRes);
      setStage("submit");
      if (feeRes?.status === "PAYMENT_REQUIRED" && feeRes?.shortUrl) {
        toast.info("Processing fee payment is required before final offer submission.");
      }
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to check NBFC processing fee."));
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshProcessingFee = async () => {
    if (!selectedOffer) return;
    try {
      setBusy(true);
      const feeRes = await financeService.payProcessingFee(appPk, selectedOffer.nbfcId);
      setProcessingFee(feeRes);
      if (feeRes?.status === "PAID" || feeRes?.status === "NOT_REQUIRED") {
        toast.success("Processing fee settled! Ready to submit offer.");
      } else {
        toast.info(`Current fee status: ${feeRes?.status || "PAYMENT_REQUIRED"}`);
      }
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to refresh processing fee status."));
    } finally {
      setBusy(false);
    }
  };

  const checkSubmissionStatusOnce = useCallback(
    async (subId: string) => {
      try {
        const res = await financeService.getSubmissionStatus(appPk, subId);
        setSubmissionStatus(res);
        if (res?.submission?.status === "SUBMITTED" || res?.is_enrolled) {
          toast.success("Loan offer submitted & student auto-enrolled!");
          onEnrolled(res, application);
        }
      } catch (err) {
        console.error("Failed polling submission status", err);
      }
    },
    [appPk, application, onEnrolled, toast]
  );

  useEffect(() => {
    if (
      stage !== "submit" ||
      !submissionId ||
      submissionStatus?.submission?.status === "SUBMITTED" ||
      submissionStatus?.is_enrolled
    ) {
      return;
    }
    const id = setInterval(() => checkSubmissionStatusOnce(submissionId), 4000);
    return () => clearInterval(id);
  }, [stage, submissionId, submissionStatus, checkSubmissionStatusOnce]);

  const handleSubmitFinalOffer = async () => {
    if (!selectedOffer) return;
    try {
      setBusy(true);
      const subRes = await financeService.submitOffer(appPk, selectedOffer.offerId);
      setSubmissionId(subRes.submissionId);
      toast.info("Offer submitted to lender. Checking confirmation & enrollment...");
      await checkSubmissionStatusOnce(subRes.submissionId);
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to submit offer to lender."));
    } finally {
      setBusy(false);
    }
  };

  // Pending participant list merged with participant details
  const pendingParticipantItems = useMemo(() => {
    const map = new Map(
      (application?.participants || []).map((p) => [p.schofee_participant_id, p])
    );
    if (requiredActions.length > 0) {
      return requiredActions.map((ra) => ({
        participantId: ra.participantId,
        userType: ra.participantUserType,
        status: ra.status,
        participant: map.get(ra.participantId),
      }));
    }
    return (application?.participants || []).map((p) => ({
      participantId: p.schofee_participant_id,
      userType: p.participant_user_type,
      status: p.is_verified ? "COMPLETED" : "PENDING",
      participant: p,
    }));
  }, [application?.participants, requiredActions]);

  const allParticipantsVerified =
    Boolean(application?.schofee_loan_app_id) &&
    (application?.status === "OTP_VERIFIED" ||
      application?.status === "ENROLLED" ||
      pendingParticipantItems.every((item) => item.status !== "PENDING"));

  // Hydrate stage & saved checkpoints whenever a resumed application arrives or changes
  useEffect(() => {
    if (!application) return;
    const resumeKey = `${application.id}:${application.status}:${application.resume_step || ""}:${application.schofee_loan_app_id || ""}`;
    if (resumeKey === lastSyncedResumeKey) return;
    setLastSyncedResumeKey(resumeKey);

    setStage(resolveStageFromApplication(application));

    if (Array.isArray(application.consents) && application.consents.length > 0) {
      setConsents(application.consents);
    }

    if (application.credit_request_id || application.credit_status) {
      const creditStatus = (application.credit_status || "").toUpperCase();
      setCreditRes((prev) =>
        prev || {
          requestId: application.credit_request_id || "",
          status: creditStatus || "PROCESSING",
          otpRequired: creditStatus === "OTP_REQUIRED",
        }
      );
    }

    if (Array.isArray(application.bank_statements) && application.bank_statements.length > 0) {
      const ids = application.bank_statements
        .map((bs) => String(bs.document_id || bs.documentId || ""))
        .filter(Boolean);
      if (ids.length > 0) {
        setUploadedDocIds((prev) => (prev.length > 0 ? prev : ids));
      }
      const firstBankId = application.bank_statements.find((bs) => bs.bank_id)?.bank_id;
      if (firstBankId) {
        setSelectedBankId((prev) => prev || String(firstBankId));
      }
    }

    if (application.banking_status) {
      setBankingReportStatus((prev) => prev || application.banking_status || null);
    }

    if (application.processing_fee_url || application.processing_fee_status) {
      setProcessingFee((prev) =>
        prev || {
          loanApplicationId: String(application.schofee_loan_app_id || ""),
          nbfcId: "",
          amount: 0,
          currency: "INR",
          status:
            application.processing_fee_status ||
            (application.processing_fee_url ? "PAYMENT_REQUIRED" : "NOT_REQUIRED"),
          shortUrl: application.processing_fee_url || null,
        }
      );
    }

    if (application.submission_id) {
      setSubmissionId((prev) => prev || application.submission_id || null);
    }
  }, [application, lastSyncedResumeKey]);

  const isRejected =
    (application?.resume_step || "").toUpperCase() === "REJECTED" ||
    (application?.status || "").toUpperCase() === "REJECTED";

  const isEnrolled =
    Boolean(application?.is_completed) ||
    application?.resume_step === "COMPLETED" ||
    application?.status === "ENROLLED" ||
    application?.status === "SUBMITTED" ||
    Boolean(submissionStatus?.is_enrolled) ||
    submissionStatus?.submission?.status === "SUBMITTED";

  useEffect(() => {
    if (
      stage !== "submit" ||
      !selectedOffer ||
      processingFee ||
      isEnrolled ||
      isRejected ||
      application?.processing_fee_status === "PAID"
    ) {
      return;
    }
    let cancelled = false;
    setBusy(true);
    financeService
      .payProcessingFee(appPk, selectedOffer.nbfcId)
      .then((res) => {
        if (!cancelled) setProcessingFee(res);
      })
      .catch((err) => {
        if (!cancelled) toast.error(extractFinanceError(err, "Failed to check NBFC processing fee."));
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [stage, selectedOffer, processingFee, isEnrolled, isRejected, application?.processing_fee_status, appPk, toast]);

  return (
    <div className="space-y-6">
      {/* ─── Header Card + Stage Navigation ──────────────────── */}
      <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900 bg-gradient-to-r from-indigo-50/70 via-card to-amber-50/40 dark:from-indigo-950/30 dark:to-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                SchoFee Education Loan Processing
              </h2>
              <p className="text-xs text-muted-foreground">
                {application?.loan_application_code
                  ? `Loan Code: ${application.loan_application_code}`
                  : "Complete verification, credit & bank assessment, and offer submission."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {application?.matched_month_plan?.name && (
              <Badge variant="outline" className="text-[11px] bg-indigo-50 border-indigo-200 text-indigo-700">
                {application.matched_month_plan.name}
              </Badge>
            )}
            {application?.status && (
              <Badge variant="outline" className="font-mono text-[11px] bg-background">
                {application.status}
              </Badge>
            )}
            {isEnrolled && (
              <Badge className="bg-emerald-600 text-white text-[11px]">
                Auto-Enrolled
              </Badge>
            )}
            {isRejected && (
              <Badge className="bg-destructive text-white text-[11px]">
                Rejected
              </Badge>
            )}
          </div>
        </div>

        {/* Rejected Alert Banner */}
        {isRejected && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 flex items-start gap-2.5 text-xs text-destructive">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Loan Application Rejected</p>
              <p className="mt-0.5 text-destructive/90">
                {application?.rejection_reason ||
                  application?.next_action ||
                  "This education loan application could not be approved. Please contact admissions to switch to the Institute Installment Plan."}
              </p>
            </div>
          </div>
        )}

        {/* Resume Next Action Hint */}
        {!isRejected && !isEnrolled && application?.next_action && (
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/70 dark:bg-indigo-950/30 px-3.5 py-2.5 flex items-start gap-2 text-xs text-indigo-900 dark:text-indigo-200">
            <Clock className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <span>
              <strong className="font-semibold">Resume Step:</strong> {application.next_action}
            </span>
          </div>
        )}

        {/* Interactive Stage Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
          {STAGES.map((s) => {
            const active = stage === s.id;
            const unlocked =
              s.id === "kyc" ||
              (s.id === "loan" && Boolean(application?.schofee_student_id)) ||
              Boolean(application?.schofee_loan_app_id);
            return (
              <button
                key={s.id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && setStage(s.id)}
                className={`px-2 py-2 rounded-lg text-[11px] font-semibold border transition-all text-center truncate ${
                  active
                    ? "bg-primary text-black border-primary shadow-xs"
                    : unlocked
                      ? "bg-background hover:bg-muted/50 text-foreground border-border cursor-pointer"
                      : "bg-muted/30 text-muted-foreground/60 border-border/50 cursor-not-allowed"
                }`}
              >
                {s.short}
              </button>
            );
          })}
        </div>
      </div>

      {/* ─── STAGE 1: Student Creation & KYC Upload (Step 2) ─────── */}
      {stage === "kyc" && (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-6">
          <FinanceKYCSection
            kycData={kycData}
            onChange={onKycChange}
            disabled={busy || Boolean(application?.schofee_student_id)}
            existingStudentAadhaar={Boolean(existingStudentAadhaarFile || existingDocs?.doc_id_card)}
            fieldErrors={kycErrors}
            onClearError={(field) =>
              setKycErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev))
            }
          />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border/60">
            <Button type="button" variant="outline" onClick={onBackToCourse} className="w-full sm:w-auto h-11">
              Back to Course Info
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={handleCreateStudent}
              className="w-full sm:flex-1 h-11 font-semibold bg-primary hover:bg-primary/90 text-black"
            >
              {busy ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Student in SchoFee...
                </>
              ) : application?.schofee_student_id ? (
                <>
                  Continue to Loan Application <ArrowRight className="w-4 h-4 ml-2" />
                </>
              ) : (
                <>
                  Create Student &amp; Submit KYC <ArrowRight className="w-4 h-4 ml-2" />
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* ─── STAGE 2: Loan Application & Fee Breakdown (Step 3) ──── */}
      {stage === "loan" && (() => {
        const activePlans = (schofeeMonthPlans || [])
          .filter((p) => p && Number(p.months) > 0 && p.is_active !== false)
          .sort((a, b) => Number(a.months) - Number(b.months));
        const selectedPlanMonths =
          activePlans.length > 0 && !activePlans.some((p) => Number(p.months) === Number(tenureMonths))
            ? Number(activePlans[0].months)
            : Number(tenureMonths || 12);
        const selectedPlan =
          application?.matched_month_plan ||
          activePlans.find((p) => Number(p.months) === selectedPlanMonths) ||
          null;
        const formatInr = (val?: string | number | null) =>
          val == null ? "—" : `₹${Number(val).toLocaleString("en-IN")}`;

        return (
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="font-bold text-sm sm:text-base">Step 2: Loan Application &amp; Fee Breakdown</h3>
                  <p className="text-xs text-muted-foreground">
                    Select the number of installment months and review your complete SchoFee fee breakdown before creating the loan application.
                  </p>
                </div>
              </div>
              {application?.schofee_student_id && (
                <Badge variant="outline" className="text-[11px] bg-emerald-50 border-emerald-200 text-emerald-700">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Student Onboarded
                </Badge>
              )}
            </div>

            {onTenureChange && onAdvanceEmisChange && onDownPaymentChange && (
              <FinanceLoanConfigCard
                totalCourseFees={totalCourseFees}
                selectedTenure={selectedPlanMonths}
                onTenureChange={onTenureChange}
                advanceEmiCount={advanceEmis}
                onAdvanceEmiCountChange={onAdvanceEmisChange}
                downPayment={downPayment}
                onDownPaymentChange={onDownPaymentChange}
                discountAmount={discountAmount}
                onDiscountAmountChange={onDiscountAmountChange}
                maxTenureMonths={maxTenureMonths}
                schofeeMonthPlans={activePlans}
                disabled={busy || Boolean(application?.schofee_loan_app_id)}
              />
            )}

            {/* Complete Fee Breakdown for Selected Installment Months */}
            <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900 overflow-hidden bg-indigo-50/30 dark:bg-indigo-950/15">
              <div className="px-4 py-2.5 bg-indigo-100/60 dark:bg-indigo-900/30 border-b border-indigo-200/60 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
                  Loan Fee Breakdown ({selectedPlanMonths} Months)
                </span>
                {selectedPlan?.name && (
                  <span className="text-[11px] font-mono text-indigo-800 dark:text-indigo-300">
                    {selectedPlan.name}
                  </span>
                )}
              </div>
              <div className="p-4 space-y-2.5 text-sm">
                {selectedPlan ? (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Institute Fee</span>
                      <span className="font-medium text-foreground">{formatInr(selectedPlan.institute_base_amount)}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">ICSI Fees (Registration + Exam)</span>
                      <span className="font-medium text-foreground">{formatInr(selectedPlan.icsi_fees_amount)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t border-indigo-200/50">
                      <span className="font-semibold text-foreground">SchoFee Base Amount</span>
                      <span className="font-semibold text-foreground">{formatInr(selectedPlan.schofee_base_amount)}</span>
                    </div>
                    {selectedPlan.schofee_processing_fee_amount != null && (
                      <div className="flex justify-between items-center text-xs text-muted-foreground">
                        <span>
                          Processing Fee ({Number(selectedPlan.schofee_processing_fee_percent ?? 1).toFixed(2)}%)
                        </span>
                        <span className="font-medium text-foreground">{formatInr(selectedPlan.schofee_processing_fee_amount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 border-t border-indigo-200/60">
                      <span className="font-bold text-foreground">Total SchoFee Course Amount</span>
                      <span className="text-base font-extrabold text-indigo-700 dark:text-indigo-300">
                        {formatInr(selectedPlan.schofee_total_amount)}
                      </span>
                    </div>
                    {(downPayment || 0) > 0 && (
                      <div className="flex justify-between items-center text-xs text-muted-foreground">
                        <span>Less: Down Payment / Token</span>
                        <span className="font-medium text-foreground">− {formatInr(downPayment)}</span>
                      </div>
                    )}
                    {(discountAmount || 0) > 0 && (
                      <div className="flex justify-between items-center text-xs text-muted-foreground">
                        <span>Less: Discount Amount</span>
                        <span className="font-medium text-emerald-700">− {formatInr(discountAmount)}</span>
                      </div>
                    )}
                    {(advanceEmis || 0) > 0 && (
                      <div className="flex justify-between items-center text-xs text-muted-foreground">
                        <span>Advance EMI Count</span>
                        <span className="font-medium text-foreground">{advanceEmis}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center bg-card/80 rounded-lg border border-indigo-200/60 px-3 py-2">
                      <span className="text-xs font-semibold text-foreground">Estimated Monthly Installment</span>
                      <span className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
                        {formatInr(
                          (downPayment || 0) + (discountAmount || 0) > 0
                            ? Math.round(
                                Math.max(
                                  0,
                                  Number(selectedPlan.schofee_total_amount || 0) -
                                    (downPayment || 0) -
                                    (discountAmount || 0)
                                ) / Math.max(1, selectedPlanMonths)
                              )
                            : selectedPlan.schofee_per_installment_amount
                        )}{" "}
                        / month
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Total Course Fee</span>
                      <span className="font-semibold text-foreground">{formatInr(totalCourseFees)}</span>
                    </div>
                    {(downPayment || 0) > 0 && (
                      <div className="flex justify-between items-center text-xs text-muted-foreground">
                        <span>Less: Down Payment / Token</span>
                        <span className="font-medium text-foreground">− {formatInr(downPayment)}</span>
                      </div>
                    )}
                    {(discountAmount || 0) > 0 && (
                      <div className="flex justify-between items-center text-xs text-muted-foreground">
                        <span>Less: Discount Amount</span>
                        <span className="font-medium text-emerald-700">− {formatInr(discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 border-t border-indigo-200/50">
                      <span className="text-xs font-semibold text-foreground">Estimated Monthly Installment ({selectedPlanMonths} Months)</span>
                      <span className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
                        {formatInr(
                          Math.round(
                            Math.max(0, totalCourseFees - (downPayment || 0) - (discountAmount || 0)) /
                              Math.max(1, selectedPlanMonths)
                          )
                        )}{" "}
                        / month
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-border/60">
              <Button type="button" variant="outline" onClick={() => setStage("kyc")} className="w-full sm:w-auto h-11">
                Back to KYC
              </Button>
              <Button
                type="button"
                disabled={busy}
                onClick={handleCreateLoanApplication}
                className="w-full sm:flex-1 h-11 font-semibold bg-primary hover:bg-primary/90 text-black"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating Loan Application...
                  </>
                ) : application?.schofee_loan_app_id ? (
                  <>
                    Continue to Consents &amp; OTP <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                ) : (
                  <>
                    Create Loan Application ({selectedPlanMonths} Months) <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </div>
        );
      })()}

      {/* ─── STAGE 2: Consents & Participant OTP (Steps 4–5) ────── */}
      {stage === "otp" && (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-6">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-primary" />
              <div>
                <h3 className="font-bold text-sm sm:text-base">Step 3: Consents &amp; Participant OTP</h3>
                <p className="text-xs text-muted-foreground">
                  Review SchoFee terms and verify OTP for each required participant.
                </p>
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={fetchConsentsAndActions}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh
            </Button>
          </div>

          {/* Consents */}
          {consents.length > 0 && (
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3">
              <div className="text-xs font-semibold text-foreground">SchoFee Terms &amp; Consents</div>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                {consents.map((c, idx) => (
                  <li key={idx} className="leading-relaxed">
                    • {c.line}
                  </li>
                ))}
              </ul>
              <label className="flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => {
                    setConsentAccepted(e.target.checked);
                    if (e.target.checked && otpErrors.consent) {
                      setOtpErrors((prev) => ({ ...prev, consent: undefined }));
                    }
                  }}
                  className="h-4 w-4 rounded border-border"
                />
                <span>I agree to the above SchoFee Terms &amp; Conditions and Privacy Policy.</span>
              </label>
              <FieldError message={otpErrors.consent} />
            </div>
          )}

          {/* Participant OTP cards */}
          <div className="space-y-3">
            {pendingParticipantItems.map((item) => {
              const p = item.participant;
              const isVerified = item.status !== "PENDING" || p?.is_verified;
              const busyThis = otpBusyParticipant === item.participantId;
              const roleLabel =
                item.userType === 5 || p?.role === "CO_APPLICANT" ? "Co-Applicant" : "Primary Applicant";

              return (
                <div
                  key={item.participantId}
                  className={`rounded-xl border p-4 space-y-3 ${
                    isVerified ? "border-emerald-300 bg-emerald-50/40 dark:bg-emerald-950/20" : "border-border bg-muted/20"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">{p?.full_name || roleLabel}</span>
                        <Badge variant="secondary" className="text-[10px]">
                          {roleLabel}
                        </Badge>
                      </div>
                      {p?.mobile_number && (
                        <p className="text-xs text-muted-foreground font-mono mt-0.5">+91 {p.mobile_number}</p>
                      )}
                    </div>
                    {isVerified ? (
                      <Badge className="bg-emerald-600 text-white text-xs gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                      </Badge>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyThis}
                        onClick={() => handleSendParticipantOTP(item.participantId)}
                      >
                        {busyThis ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : null}
                        Send OTP
                      </Button>
                    )}
                  </div>

                  {!isVerified && (
                    <div className="space-y-1">
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Input
                          value={otpInputs[item.participantId] || ""}
                          inputMode="numeric"
                          onChange={(e) => {
                            setOtpInputs((prev) => ({
                              ...prev,
                              [item.participantId]: sanitizeDigits(e.target.value, 8),
                            }));
                            if (otpErrors[item.participantId]) {
                              setOtpErrors((prev) => ({ ...prev, [item.participantId]: undefined }));
                            }
                          }}
                          maxLength={8}
                          placeholder="Enter OTP"
                          className={errorInputClass(Boolean(otpErrors[item.participantId]), "h-10 font-mono text-sm sm:max-w-xs")}
                        />
                        <Button
                          type="button"
                          disabled={busyThis}
                          onClick={() => handleVerifyParticipantOTP(item.participantId)}
                          className="h-10 bg-primary text-black hover:bg-primary/90 font-semibold"
                        >
                          Verify OTP
                        </Button>
                      </div>
                      <FieldError message={otpErrors[item.participantId]} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-border/60">
            <Button type="button" variant="outline" onClick={() => setStage("loan")}>
              Back to Loan Plan
            </Button>
            <Button
              type="button"
              disabled={!allParticipantsVerified}
              onClick={() => setStage("credit")}
              className="bg-primary text-black hover:bg-primary/90 font-semibold"
            >
              Next: Credit Report <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* ─── STAGE 3: Credit Report & Bureau OTP (Step 6) ──────── */}
      {stage === "credit" && (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-border/60">
            <FileSearch className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-bold text-sm sm:text-base">Step 4: Credit Report &amp; Bureau OTP</h3>
              <p className="text-xs text-muted-foreground">
                Request credit bureau report. If Bureau OTP is required, verify below.
              </p>
            </div>
          </div>

          {application?.participants && application.participants.length > 1 && (
            <div className="space-y-1.5 max-w-sm">
              <Label className="text-xs font-medium">Select Participant</Label>
              <Select value={creditParticipantId} onValueChange={setCreditParticipantId}>
                <SelectTrigger className="h-10 text-xs sm:text-sm">
                  <SelectValue placeholder="Choose participant" />
                </SelectTrigger>
                <SelectContent>
                  {application.participants.map((p) => (
                    <SelectItem key={p.schofee_participant_id} value={p.schofee_participant_id}>
                      {p.full_name} ({p.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {!creditRes ? (
            <Button
              type="button"
              disabled={busy}
              onClick={handleRequestCreditReport}
              className="h-11 bg-primary text-black hover:bg-primary/90 font-semibold"
            >
              {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Request Credit Report
            </Button>
          ) : creditRes.otpRequired ? (
            <div className="rounded-xl border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-900 dark:text-amber-200">
                  Bureau OTP Required (Request ID: {creditRes.requestId})
                </span>
                <span className="text-muted-foreground">
                  Attempts: {bureauAttempts}/5 • Resends: {bureauResendCount}/3
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={bureauOtp}
                    inputMode="numeric"
                    onChange={(e) => {
                      setBureauOtp(sanitizeDigits(e.target.value, 8));
                      if (bureauOtpError) setBureauOtpError(undefined);
                    }}
                    maxLength={8}
                    placeholder="Enter 6-digit Bureau OTP"
                    className={errorInputClass(Boolean(bureauOtpError), "h-10 font-mono text-sm sm:max-w-xs bg-background")}
                  />
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={handleVerifyBureauOTP}
                    className="h-10 bg-primary text-black hover:bg-primary/90 font-semibold"
                  >
                    {busy ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : null}
                    Verify Bureau OTP
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy || bureauResendCount >= 3}
                    onClick={handleResendBureauOTP}
                    className="h-10"
                  >
                    Resend OTP
                  </Button>
                </div>
                <FieldError message={bureauOtpError} />
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/50 p-4 flex items-center gap-3 text-xs sm:text-sm text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                Credit report request submitted (Status: <strong>{creditRes.status}</strong>). You can proceed to bank statements.
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-border/60">
            <Button type="button" variant="outline" onClick={() => setStage("otp")}>
              Back
            </Button>
            <Button
              type="button"
              onClick={() => setStage("banking")}
              className="bg-primary text-black hover:bg-primary/90 font-semibold"
            >
              Next: Bank Statements <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* ─── STAGE 4: Bank Statements & Banking Report (Step 7) ── */}
      {stage === "banking" && (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-border/60">
            <Building2 className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-bold text-sm sm:text-base">Step 5: Bank Statements &amp; Banking Report</h3>
              <p className="text-xs text-muted-foreground">
                Upload PDF bank statement(s), validate them, and request your banking report.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Select Bank *</Label>
              <Select
                value={selectedBankId}
                onValueChange={(val) => {
                  setSelectedBankId(val);
                  if (bankingErrors.selectedBankId) {
                    setBankingErrors((prev) => ({ ...prev, selectedBankId: undefined }));
                  }
                }}
                disabled={banksLoading}
              >
                <SelectTrigger className={errorInputClass(Boolean(bankingErrors.selectedBankId), "h-10 text-xs sm:text-sm")}>
                  <SelectValue placeholder={banksLoading ? "Loading banks..." : "Choose your bank"} />
                </SelectTrigger>
                <SelectContent>
                  {banks.map((b) => (
                    <SelectItem key={b.institutionID} value={String(b.institutionID)}>
                      {b.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={bankingErrors.selectedBankId} />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">PDF Password (Optional)</Label>
              <Input
                type="password"
                value={statementPassword}
                maxLength={100}
                onChange={(e) => setStatementPassword(e.target.value)}
                placeholder="If statement PDF is password-protected"
                className="h-10 text-xs sm:text-sm"
              />
            </div>
          </div>

          {/* File upload dropzone */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">Upload PDF Bank Statement(s)</Label>
            <label
              className={errorInputClass(
                Boolean(bankingErrors.statementFiles),
                "flex flex-col items-center justify-center gap-1.5 p-4 rounded-xl border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 cursor-pointer transition-colors"
              )}
            >
              <Upload className="w-5 h-5 text-muted-foreground" />
              <span className="text-xs font-medium text-foreground">
                {statementFiles.length > 0
                  ? `${statementFiles.length} file(s) selected: ${statementFiles.map((f) => f.name).join(", ")}`
                  : "Click to select one or more PDF bank statements"}
              </span>
              <input
                type="file"
                accept=".pdf"
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  setStatementFiles(files);
                  if (bankingErrors.statementFiles) {
                    setBankingErrors((prev) => ({ ...prev, statementFiles: undefined }));
                  }
                }}
              />
            </label>
            <FieldError message={bankingErrors.statementFiles} />
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={handleUploadBankStatements}
              className="h-10"
            >
              {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
              Upload Statement(s)
            </Button>
          </div>

          {/* Uploaded Document List (Validate / Reupload / Delete) */}
          {uploadedDocIds.length > 0 && (
            <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Uploaded Statements ({uploadedDocIds.length})
                </span>
                {statementValidated && (
                  <Badge className="bg-emerald-600 text-white text-[10px]">VALID</Badge>
                )}
              </div>
              <div className="space-y-2">
                {uploadedDocIds.map((docId, idx) => (
                  <div
                    key={docId}
                    className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-background border border-border text-xs"
                  >
                    <span className="font-mono truncate">
                      Statement #{idx + 1}: {docId}
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center px-2.5 py-1 rounded border border-border hover:bg-muted cursor-pointer text-[11px] font-medium">
                        {reuploadDocId === docId ? "Replacing..." : "Replace PDF"}
                        <input
                          type="file"
                          accept=".pdf"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleReuploadBankStatement(docId, f);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteBankStatement(docId)}
                        className="h-7 px-2 text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* Validate & Request Report Actions (work with uploadedDocIds or backend-persisted statements) */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={handleValidateBankStatements}
            >
              Validate Statements
            </Button>
            <Button
              type="button"
              disabled={busy || (uploadedDocIds.length > 0 && !statementValidated)}
              onClick={handleRequestBankingReport}
              className="bg-primary text-black hover:bg-primary/90 font-semibold"
            >
              Request Banking Report
            </Button>
          </div>

          {bankingReportStatus && (
            <div className="text-xs text-emerald-700 font-medium">
              Banking Report Status: {bankingReportStatus}
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-border/60">
            <Button type="button" variant="outline" onClick={() => setStage("credit")}>
              Back
            </Button>
            <Button
              type="button"
              onClick={() => setStage("reports_offers")}
              className="bg-primary text-black hover:bg-primary/90 font-semibold"
            >
              Next: Reports &amp; Offers <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      )}

      {/* ─── STAGE 5: Reports, Loan 360, CAM Check & Offers (Steps 8–9) ── */}
      {stage === "reports_offers" && (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-6">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-primary" />
              <div>
                <h3 className="font-bold text-sm sm:text-base">Step 6: Reports, CAM Check &amp; NBFC Offers</h3>
                <p className="text-xs text-muted-foreground">
                  Once Credit &amp; Banking reports complete CAM readiness, evaluate and pick an NBFC offer.
                </p>
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={fetchAssessmentAndOffers}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh Status
            </Button>
          </div>

          {/* Status Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-border p-3 bg-muted/20">
              <span className="text-muted-foreground block">Credit Report</span>
              <span className="font-bold text-sm text-foreground">
                {loan360?.isCreditReportFetched ? "Completed" : "Processing..."}
              </span>
              {loan360?.studentDetail?.creditScore != null && (
                <span className="block text-[11px] text-emerald-700 font-semibold mt-0.5">
                  Credit Score: {loan360.studentDetail.creditScore}
                </span>
              )}
            </div>
            <div className="rounded-xl border border-border p-3 bg-muted/20">
              <span className="text-muted-foreground block">Banking Report</span>
              <span className="font-bold text-sm text-foreground">
                {loan360?.isBankingReportFetched ? "Completed" : "Processing..."}
              </span>
            </div>
            <div className="rounded-xl border border-border p-3 bg-muted/20">
              <span className="text-muted-foreground block">CAM Readiness</span>
              <span className="font-bold text-sm text-foreground">
                {camReady?.isProceedForCamReport ? "Ready for Offers" : "Pending Reports"}
              </span>
              {loan360?.loanDetail?.currentStatus && (
                <span className="block text-[11px] text-muted-foreground mt-0.5">
                  Loan 360: {loan360.loanDetail.currentStatus}
                  {loan360.loanDetail.nbfcBankName ? ` (${loan360.loanDetail.nbfcBankName})` : ""}
                </span>
              )}
            </div>
          </div>

          {/* PDF Reports */}
          {reports?.studentReports && reports.studentReports.length > 0 && (
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Generated Assessment Reports</Label>
              <div className="flex flex-wrap gap-2">
                {reports.studentReports.map((r, idx) => (
                  <a
                    key={idx}
                    href={r.filePath}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-muted/30 hover:bg-muted text-xs font-medium"
                  >
                    <FileText className="w-3.5 h-3.5 text-primary" />
                    <span>{r.name}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Trigger Offer Evaluation */}
          <div className="space-y-3">
            <Button
              type="button"
              disabled={!camReady?.isProceedForCamReport || evaluatingOffers}
              onClick={handleEvaluateOffers}
              className="bg-primary text-black hover:bg-primary/90 font-semibold"
            >
              {evaluatingOffers && offersData?.evaluationStatus !== "READY" ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Evaluating Offers...
                </>
              ) : (
                "Evaluate Eligible NBFC Offers"
              )}
            </Button>

            {offersData && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold">Evaluation:</span>
                  <Badge variant="outline">{offersData.evaluationStatus || "PENDING"}</Badge>
                  {offersData.policyEvaluationStatus && (
                    <Badge variant="secondary">{offersData.policyEvaluationStatus}</Badge>
                  )}
                </div>

                {offersData.items && offersData.items.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {offersData.items.map((offer) => {
                      const isSelected = selectedOffer?.offerId === offer.offerId;
                      return (
                        <div
                          key={offer.offerId}
                          className={`rounded-xl border-2 p-4 space-y-3 transition-all ${
                            isSelected ? "border-primary bg-primary/5" : "border-border bg-background"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-sm">{offer.lenderName}</span>
                            <Badge className="bg-emerald-100 text-emerald-800 border-0">
                              {offer.tenureInMonths} Months
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-muted-foreground block">Monthly EMI</span>
                              <span className="font-bold text-sm">
                                ₹{Number(offer.emiAmount).toLocaleString("en-IN")}/mo
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-foreground block">Processing Fee</span>
                              <span className="font-semibold">
                                ₹{Number(offer.processingFee).toLocaleString("en-IN")}
                              </span>
                            </div>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => handleSelectOfferAndCheckFee(offer)}
                            className="w-full bg-primary text-black hover:bg-primary/90 font-semibold"
                          >
                            Select Offer &amp; Proceed
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg border">
                    No NBFC offers listed yet. Refresh once evaluation completes.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-border/60">
            <Button type="button" variant="outline" onClick={() => setStage("banking")}>
              Back
            </Button>
            {!selectedOffer && !isEnrolled && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/60 dark:bg-amber-950/20 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-amber-900 dark:text-amber-200 font-medium">
                No NBFC offer selected yet. Return to Step 6 (CAM &amp; Offers) to select an eligible offer.
              </span>
              <Button type="button" size="sm" variant="outline" onClick={() => setStage("reports_offers")}>
                Go to Offers
              </Button>
            </div>
          )}

          {selectedOffer && (
              <Button
                type="button"
                onClick={() => setStage("submit")}
                className="bg-primary text-black hover:bg-primary/90 font-semibold"
              >
                Next: Fee &amp; Submit <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ─── STAGE 6: Processing Fee & Final Submit (Steps 10–11) ─── */}
      {stage === "submit" && (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-border/60">
            <CreditCard className="w-5 h-5 text-primary" />
            <div>
              <h3 className="font-bold text-sm sm:text-base">Step 7: Processing Fee &amp; Final Submission</h3>
              <p className="text-xs text-muted-foreground">
                Pay any required lender processing fee and submit the selected offer to auto-enroll.
              </p>
            </div>
          </div>

          {!selectedOffer && !isEnrolled && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/60 dark:bg-amber-950/20 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-amber-900 dark:text-amber-200 font-medium">
                No NBFC offer selected yet. Return to Step 6 (CAM &amp; Offers) to select an eligible offer.
              </span>
              <Button type="button" size="sm" variant="outline" onClick={() => setStage("reports_offers")}>
                Go to Offers
              </Button>
            </div>
          )}

          {selectedOffer && (
            <div className="rounded-xl border border-border bg-muted/20 p-4 grid grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-muted-foreground block">Lender</span>
                <span className="font-bold text-foreground">{selectedOffer.lenderName}</span>
              </div>
              <div>
                <span className="text-muted-foreground block">EMI</span>
                <span className="font-bold text-foreground">
                  ₹{Number(selectedOffer.emiAmount).toLocaleString("en-IN")}/mo ({selectedOffer.tenureInMonths}m)
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block">Processing Fee</span>
                <span className="font-bold text-foreground">
                  ₹{Number(selectedOffer.processingFee).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          )}

          {/* Processing Fee Status */}
          {processingFee?.status === "PAYMENT_REQUIRED" && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/70 dark:bg-amber-950/20 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Processing Fee Payment Required (₹{processingFee.amount})</span>
                </div>
                {processingFee.expiresAt && (
                  <span className="text-[11px] text-muted-foreground">
                    Expires: {new Date(processingFee.expiresAt).toLocaleString("en-IN")}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {processingFee.shortUrl && (
                  <a
                    href={processingFee.shortUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-black font-semibold hover:bg-primary/90"
                  >
                    Pay Processing Fee <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                <Button type="button" variant="outline" size="sm" disabled={busy} onClick={handleRefreshProcessingFee}>
                  <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Refresh Payment Status
                </Button>
              </div>
            </div>
          )}

          {(processingFee?.status === "PAID" || processingFee?.status === "NOT_REQUIRED") && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/60 p-3 text-xs text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Processing fee status: <strong>{processingFee.status}</strong>. Ready to submit offer!</span>
            </div>
          )}

          {/* Submission Status */}
          {submissionId && !isEnrolled && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 flex items-center justify-between gap-3 text-xs text-blue-900">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 animate-spin text-blue-600" />
                <span>
                  Submission <strong>{submissionId}</strong> status:{" "}
                  <strong>{submissionStatus?.submission?.status || "ACCEPTED"}</strong> (polling for enrollment...)
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => checkSubmissionStatusOnce(submissionId)}
              >
                Check Now
              </Button>
            </div>
          )}

          {isEnrolled && (
            <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50/70 p-4 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-950">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-bold">Loan Confirmed &amp; Student Auto-Enrolled!</div>
                  <div className="text-xs text-emerald-800">
                    Proceed to Step 4 to upload your remaining admission documents.
                  </div>
                </div>
              </div>
              <Button
                type="button"
                onClick={onNextDocuments}
                className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
              >
                Next: Documents <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-border/60">
            <Button type="button" variant="outline" onClick={() => setStage("reports_offers")}>
              Back to Offers
            </Button>

            {!isEnrolled && (
              <Button
                type="button"
                disabled={
                  busy ||
                  !selectedOffer ||
                  Boolean(submissionId) ||
                  processingFee?.status === "PAYMENT_REQUIRED"
                }
                onClick={handleSubmitFinalOffer}
                className="bg-primary text-black hover:bg-primary/90 font-semibold"
              >
                {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                Submit Offer &amp; Enroll
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
