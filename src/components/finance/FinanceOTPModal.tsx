import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { financeService } from "@/service/financeService";
import { FinanceApplication, FinanceParticipant } from "@/types/finance";
import {
  ShieldCheck,
  Smartphone,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  FileCheck,
  Check,
} from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  application: FinanceApplication | null;
  onVerificationComplete: () => void;
}

export const FinanceOTPModal: React.FC<Props> = ({
  isOpen,
  onClose,
  application,
  onVerificationComplete,
}) => {
  const [participants, setParticipants] = useState<FinanceParticipant[]>([]);
  const [activeParticipantIndex, setActiveParticipantIndex] = useState(0);
  const [stage, setStage] = useState<"LOAN_OTP" | "CREDIT_OTP">("LOAN_OTP");
  const [otp, setOtp] = useState("");
  const [verificationId, setVerificationId] = useState("");
  const [creditRequestId, setCreditRequestId] = useState("");
  const [creditResendCount, setCreditResendCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(60);

  // Sync participants whenever application changes
  useEffect(() => {
    if (application?.participants && application.participants.length > 0) {
      setParticipants(application.participants);
      const firstUnverified = application.participants.findIndex(
        (p) => !p.is_verified || !p.credit_verified
      );
      setActiveParticipantIndex(firstUnverified >= 0 ? firstUnverified : 0);
      setStage("LOAN_OTP");
      setOtp("");
      setError(null);
    }
  }, [application]);

  const currentParticipant = participants[activeParticipantIndex];

  // Auto-send OTP when opening or switching participants
  useEffect(() => {
    if (isOpen && application && currentParticipant) {
      if (!currentParticipant.is_verified) {
        setStage("LOAN_OTP");
        handleSendLoanOTP();
      } else if (!currentParticipant.credit_verified) {
        setStage("CREDIT_OTP");
        handleStartCreditReport();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeParticipantIndex, application?.id]);

  // Countdown timer
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer((t) => t - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendTimer]);

  /* ── 1. Dispatch Loan Application OTP ── */
  const handleSendLoanOTP = async () => {
    if (!application || !currentParticipant) return;
    setIsSendingOtp(true);
    setError(null);
    try {
      const res = await financeService.sendParticipantOTP(
        application.id,
        currentParticipant.schofee_participant_id
      );
      if (res?.verification_id) {
        setVerificationId(res.verification_id);
      }
      setResendTimer(60);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to dispatch loan OTP. Please check mobile number.";
      setError(msg);
    } finally {
      setIsSendingOtp(false);
    }
  };

  /* ── 2. NEW API 1: Start Credit Report Request ── */
  const handleStartCreditReport = async () => {
    if (!application || !currentParticipant) return;
    setIsSendingOtp(true);
    setError(null);
    try {
      const res = await financeService.requestParticipantCreditReport(
        application.id,
        currentParticipant.schofee_participant_id
      );
      if (res?.request_id) {
        setCreditRequestId(res.request_id);
      }

      if (res?.otp_required) {
        setStage("CREDIT_OTP");
        setOtp("");
        setResendTimer(60);
        setCreditResendCount(0);
      } else {
        // Consent already on file or not required -> Mark credit verified
        markParticipantCreditVerified();
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to initiate credit report request.";
      setError(msg);
    } finally {
      setIsSendingOtp(false);
    }
  };

  /* ── 3. NEW API 2: Resend Credit Bureau Consent OTP ── */
  const handleResendCreditOTP = async () => {
    if (!application || !currentParticipant) return;
    if (creditResendCount >= 3) {
      setError("The credit OTP attempt limit has been reached (maximum 3 attempts).");
      return;
    }

    setIsSendingOtp(true);
    setError(null);
    try {
      const res = await financeService.resendParticipantCreditOTP(
        application.id,
        currentParticipant.schofee_participant_id,
        creditRequestId
      );
      if (res?.request_id) {
        setCreditRequestId(res.request_id);
      }
      setCreditResendCount((prev) => prev + 1);
      setResendTimer(60);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to resend credit bureau OTP.";
      setError(msg);
    } finally {
      setIsSendingOtp(false);
    }
  };

  /* ── 4. Verify Loan Application OTP ── */
  const handleVerifyLoanOTP = async () => {
    if (!application || !currentParticipant || otp.trim().length < 4) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await financeService.verifyParticipantOTP(
        application.id,
        currentParticipant.schofee_participant_id,
        otp.trim(),
        verificationId
      );

      // Update participant loan verification flag
      const updated = [...participants];
      if (updated[activeParticipantIndex]) {
        updated[activeParticipantIndex].is_verified = true;
      }
      setParticipants(updated);
      setOtp("");

      // Check if backend auto-initiated Credit Report Request
      const creditReqId = res?.credit_request_id || res?.credit_report?.request_id;
      const isCreditOtpRequired = res?.credit_otp_required ?? res?.credit_report?.otp_required;

      if (creditReqId) {
        setCreditRequestId(creditReqId);
      }

      if (isCreditOtpRequired) {
        // Transition to Stage 2: Credit Bureau Consent OTP
        setStage("CREDIT_OTP");
        setResendTimer(60);
        setCreditResendCount(0);
      } else if (res?.is_complete) {
        // Entire application is complete
        onVerificationComplete();
      } else {
        // If not explicitly provided, call NEW API 1 directly
        await handleStartCreditReport();
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Invalid OTP code. Please enter the correct code.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  /* ── 5. NEW API 3: Verify Credit Bureau Consent OTP ── */
  const handleVerifyCreditOTP = async () => {
    if (!application || !currentParticipant || otp.trim().length < 4) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await financeService.verifyParticipantCreditOTP(
        application.id,
        currentParticipant.schofee_participant_id,
        otp.trim(),
        creditRequestId
      );

      markParticipantCreditVerified(res?.is_complete);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Invalid credit bureau OTP. Please enter the correct code.";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  /* ── Helper: Advance Participant or Complete ── */
  const markParticipantCreditVerified = (backendIsComplete?: boolean) => {
    const updated = [...participants];
    if (updated[activeParticipantIndex]) {
      updated[activeParticipantIndex].credit_verified = true;
      updated[activeParticipantIndex].is_verified = true;
    }
    setParticipants(updated);
    setOtp("");

    if (backendIsComplete || updated.every((p) => p.is_verified && p.credit_verified)) {
      onVerificationComplete();
    } else {
      // Find next participant who needs verification
      const nextIdx = updated.findIndex((p) => !p.is_verified || !p.credit_verified);
      if (nextIdx !== -1) {
        setActiveParticipantIndex(nextIdx);
        setStage("LOAN_OTP");
        setCreditRequestId("");
        setCreditResendCount(0);
      } else {
        onVerificationComplete();
      }
    }
  };

  if (!isOpen || !currentParticipant) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-6 rounded-2xl bg-white dark:bg-slate-950">
        <DialogHeader className="space-y-2 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 mx-auto flex items-center justify-center shadow-xs">
            {stage === "CREDIT_OTP" ? (
              <FileCheck className="w-6 h-6 text-indigo-600" />
            ) : (
              <Smartphone className="w-6 h-6 text-indigo-600" />
            )}
          </div>
          <DialogTitle className="text-lg font-bold text-foreground">
            {stage === "CREDIT_OTP"
              ? "Credit Bureau Consent OTP"
              : "SchoFee Loan Application OTP"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {stage === "CREDIT_OTP"
              ? "Enter the 6-digit Credit Bureau OTP sent to authorize your credit report check with CIBIL / Experian."
              : "Enter the 6-digit verification code sent to confirm your education loan application."}
          </DialogDescription>
        </DialogHeader>

        {/* Multi-Stage Step Indicator */}
        <div className="flex items-center justify-center gap-2 my-2">
          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
              stage === "LOAN_OTP"
                ? "bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-200"
                : "bg-emerald-50 text-emerald-800 border-emerald-200"
            }`}
          >
            {currentParticipant.is_verified ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] flex items-center justify-center font-bold">
                1
              </span>
            )}
            <span>Loan Application</span>
          </div>

          <span className="text-muted-foreground text-xs">→</span>

          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
              stage === "CREDIT_OTP"
                ? "bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-200"
                : currentParticipant.credit_verified
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-muted text-muted-foreground border-border"
            }`}
          >
            {currentParticipant.credit_verified ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <span
                className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold ${
                  stage === "CREDIT_OTP"
                    ? "bg-indigo-600 text-white"
                    : "bg-muted-foreground/30 text-muted-foreground"
                }`}
              >
                2
              </span>
            )}
            <span>Credit Bureau Consent</span>
          </div>
        </div>

        {/* Participant Indicator Card */}
        <div className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900 flex items-center justify-between text-xs my-1">
          <div>
            <span className="font-bold text-foreground block">{currentParticipant.full_name}</span>
            <span className="text-muted-foreground text-[11px]">
              +91 {currentParticipant.mobile_number} (
              {currentParticipant.role === "CO_APPLICANT"
                ? "Co-Applicant"
                : "Primary Applicant"}
              )
            </span>
          </div>
          <Badge
            variant="outline"
            className="bg-indigo-100/70 text-indigo-800 border-indigo-200 text-[10px]"
          >
            Participant {activeParticipantIndex + 1} of {participants.length}
          </Badge>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* OTP Input Field */}
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground block text-center">
              {stage === "CREDIT_OTP"
                ? "Enter 6-Digit Credit Bureau OTP"
                : "Enter 6-Digit Loan OTP"}
            </label>
            <Input
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              className="text-center font-mono text-2xl tracking-widest h-12 font-bold bg-white dark:bg-slate-900 border-indigo-200"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && otp.length >= 4) {
                  if (stage === "CREDIT_OTP") {
                    handleVerifyCreditOTP();
                  } else {
                    handleVerifyLoanOTP();
                  }
                }
              }}
            />
            {stage === "CREDIT_OTP" && (
              <p className="text-[10px] text-center text-muted-foreground">
                Authorize CIBIL / Experian report inquiry for instant loan sanctioning.
              </p>
            )}
          </div>

          <Button
            onClick={stage === "CREDIT_OTP" ? handleVerifyCreditOTP : handleVerifyLoanOTP}
            disabled={isLoading || otp.length < 4}
            className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                {stage === "CREDIT_OTP" ? "Verifying Credit Consent..." : "Verifying Loan OTP..."}
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 mr-2" />
                {stage === "CREDIT_OTP"
                  ? "Verify & Authorize Credit Bureau"
                  : "Verify Loan Application"}
              </>
            )}
          </Button>

          <div className="text-center pt-1">
            {resendTimer > 0 ? (
              <span className="text-xs text-muted-foreground">
                Resend OTP in <strong className="text-foreground">{resendTimer}s</strong>
              </span>
            ) : stage === "CREDIT_OTP" ? (
              creditResendCount >= 3 ? (
                <span className="text-xs text-rose-600 font-medium">
                  Credit OTP resend limit reached (3/3).
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendCreditOTP}
                  disabled={isSendingOtp}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                >
                  {isSendingOtp
                    ? "Sending..."
                    : `Didn't receive code? Resend Credit OTP (${3 - creditResendCount} left)`}
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={handleSendLoanOTP}
                disabled={isSendingOtp}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
              >
                {isSendingOtp ? "Sending..." : "Didn't receive code? Resend OTP"}
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
