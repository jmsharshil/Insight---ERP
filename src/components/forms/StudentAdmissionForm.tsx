import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { useDropdown } from "@/hooks/useDropdown";
import { useIndianCities, useIndianStates } from "@/hooks/useIndianStates";
import { admissionActions } from "@/redux/actions";
import { API } from "@/service/api";
import { AppDispatch } from "@/store";
import { axiosRequest } from "@/service/axiosRequest";
import { type FeesStructure } from "@/redux/slices/feesSlice";
import { formatCurrency, toISTDateTimeLocal, istDateTimeLocalToISO, getAvailableYears } from "@/lib/utils";
import logo from "@/assets/logo.png";
import paymentProofsGuide from "@/assets/paymentproofs.png";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckCircle2,
  GraduationCap,
  MapPin,
  Loader2,
  Mail,
  User,
  Phone,
  ClipboardList,
  Calendar,
  School,
  Award,
  Megaphone,
  ShieldCheck,
  FileImage,
  Upload,
  X,
  Camera,
  CreditCard,
  Baby,
  PenTool,
  FileCheck,
  BadgeCheck,
  AlertCircle,
  Info,
  ExternalLink,
  FileEdit,
  Search,
  Receipt,
  History,
  Printer,
  Link2,
  ArrowUpRight,
  Clock,
  Sparkles,
  ArrowLeft,
  PlusCircle,
  Copy,
  Check,
  FileText,
  Download,
} from "lucide-react";

import { financeService } from "@/service/financeService";
import type {
  SchoFeeCourse,
  SchoFeeMonthPlan,
  FinanceApplication,
} from "@/types/finance";

import { THEME } from "@/config/theme";
import {
  QUALIFICATION_OPTIONS,
  getAllowedCoursesForQualification,
  getCourseLabel,
  getDefaultCourseForQualification,
  getQualificationLabel,
} from "@/utils/courseQualification";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import { LocationSelectField } from "@/components/forms/LocationSelectField";
import IncentiveAttributionFields, {
  type IncentiveAttributionMeta,
} from "@/components/forms/IncentiveAttributionFields";
import {
  FieldErrors,
  cleanErrors,
  firstError,
  hasErrors,
  sanitizeDecimal,
  sanitizePhone,
  sanitizePincode,
  validateEmail,
  validatePercentage,
  validatePhone,
  validatePincode,
  validatePositiveNumber,
  validateRequired,
} from "@/utils/formValidation";

/* ─── Theme constants (matches LeadsInquiryForm) ──────────── */
const T = {
  ...THEME.colors,
  headingFont: THEME.fontFamily.heading,
  bodyFont: THEME.fontFamily.body,
};

/* ─── Reusable section card ────────────────────────────────── */
function SectionCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ElementType;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-2xl overflow-hidden transition-shadow duration-300 hover:shadow-md"
      style={{
        border: `1px solid ${T.border}`,
        background: T.card,
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      }}
    >
      <div
        className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-center gap-2.5"
        style={{ background: T.grayDark }}
      >
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: "rgba(247,169,0,0.15)" }}
        >
          <Icon className="w-4 h-4" style={{ color: T.primary }} />
        </div>
        <h2
          className="text-base sm:text-lg font-semibold text-white"
          style={{ fontFamily: T.headingFont }}
        >
          {title}
        </h2>
      </div>
      <div className="p-4 sm:p-6">{children}</div>
    </div>
  );
}

/* ─── Sub-section header ───────────────────────────────────── */
function SubSection({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div
        className="w-7 h-7 rounded-md flex items-center justify-center"
        style={{ background: `${T.primary}18` }}
      >
        <Icon className="w-3.5 h-3.5" style={{ color: T.primaryDark }} />
      </div>
      <h3
        className="font-semibold text-sm sm:text-base"
        style={{ color: T.text, fontFamily: T.headingFont }}
      >
        {title}
      </h3>
    </div>
  );
}

/* ─── File upload field ────────────────────────────────────── */
function FileUploadField({
  label,
  icon: Icon,
  file,
  onFileChange,
  existingUrl,
  required = false,
  accept = "image/*,.pdf,application/pdf",
  disabled = false,
  actionRight,
  error,
}: {
  label: string;
  icon: React.ElementType;
  file: File | null;
  onFileChange: (file: File | null) => void;
  existingUrl?: string | null;
  required?: boolean;
  accept?: string;
  disabled?: boolean;
  actionRight?: React.ReactNode;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
          {label} {required && <span style={{ color: T.error }}>*</span>}
        </Label>
        {actionRight}
      </div>
      <div
        className={errorInputClass(
          Boolean(error),
          `relative rounded-xl border-2 border-dashed p-4 text-center transition-all duration-200 ${
            disabled
              ? "cursor-default bg-muted/20 border-border/70"
              : "cursor-pointer hover:border-amber-400 hover:bg-amber-50/30"
          }`
        )}
        style={{ borderColor: error ? undefined : file ? T.success : existingUrl ? T.primary : T.border }}
        onClick={() => {
          if (!disabled) {
            inputRef.current?.click();
          }
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          required={required}
          disabled={disabled}
          onChange={(e) => {
            const f = e.target.files?.[0] || null;
            onFileChange(f);
          }}
        />
        {file ? (
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: `${T.success}15` }}
            >
              <CheckCircle2 className="w-5 h-5" style={{ color: T.success }} />
            </div>
            <div className="flex-1 text-left min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: T.text }}>
                {file.name}
              </p>
              <p className="text-xs" style={{ color: T.textMuted }}>
                {(file.size / 1024).toFixed(1)} KB (New file)
              </p>
            </div>
            {!disabled && (
              <button
                type="button"
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-red-50 transition-colors"
                onClick={(e) => {
                  e.stopPropagation();
                  onFileChange(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}
              >
                <X className="w-4 h-4" style={{ color: T.error }} />
              </button>
            )}
          </div>
        ) : existingUrl ? (
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-lg flex items-center justify-center"
              style={{ background: `${T.primary}15` }}
            >
              <CheckCircle2 className="w-5 h-5" style={{ color: T.primaryDark }} />
            </div>
            <div className="flex-1 text-left min-w-0">
              <p className="text-xs font-semibold text-emerald-600">
                Uploaded Document on File
              </p>
              <a
                href={existingUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1 mt-0.5 truncate max-w-[200px]"
              >
                <ExternalLink className="w-3 h-3" /> View Document
              </a>
            </div>
            {disabled ? (
              <span className="text-[11px] font-medium text-emerald-800 bg-emerald-100/70 px-2 py-1 rounded-md">
                Verified on file
              </span>
            ) : (
              <span className="text-[11px] font-medium text-amber-800 bg-amber-100/70 px-2 py-1 rounded-md">
                Click to replace
              </span>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-2">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: `${T.primary}15` }}
            >
              <Icon className="w-5 h-5" style={{ color: T.primaryDark }} />
            </div>
            <p className="text-xs font-medium" style={{ color: T.textMuted }}>
              {disabled ? "Not Provided (Optional)" : "Click to upload"}
            </p>
          </div>
        )}
      </div>
      <FieldError message={error} />
    </div>
  );
}

/* ─── Field definitions per step ────────────────────────────── */
const STEP_1_FIELDS = [
  "form_type",
  "first_name",
  "surname",
  "father_name",
  "mother_name",
  "street",
  "city",
  "state",
  "pincode",
  "country",
  "dob",
  "category",
  "phone_student",
  "phone_father",
  "phone_student_2",
  "email",
  "email_parent",
  "qualification",
  "course",
  "tenth_medium",
  "tenth_board",
  "tenth_school",
  "tenth_percentage",
  "tenth_percentile",
  "twelfth_medium",
  "twelfth_board",
  "twelfth_school",
  "tenth_coaching",
  "twelfth_coaching",
  "twelfth_percentage",
  "twelfth_percentile",
  "reference",
  "reference_name",
  "inquiry_date",
  "location",
  "branch",
  "incentive_source",
  "school",
  "school_name_manual",
  "tele_caller",
  "counsellor",
  "sales_person",
  "front_desk",
];

const STEP_2_FIELDS = [
  "qualification",
  "course",
  "group_module",
  "batch_attempt",
  "attempt_year",
  "combo_offer",
  "payment_type",
  "payment_mode",
  "cheque_no",
  "icsi_fees_payment",
  "fee_structure",
];

type PaymentFailureRetryMode = "bounced" | "cash_rejected" | null;

function getPaymentFailureRetryMode(
  paymentStatus?: string | null,
  admissionStatus?: string | null,
  paymentHistory?: any[],
  fetchedPaymentChoice?: string | null
): PaymentFailureRetryMode {
  const payStatus = (paymentStatus || "").trim().toLowerCase();
  const admStatus = (admissionStatus || "").trim().toLowerCase();
  const defaultMode = (fetchedPaymentChoice || "").trim().toLowerCase();

  if (payStatus === "bounced" || admStatus === "bounced") {
    return "bounced";
  }
  if (
    payStatus &&
    [
      "paid",
      "success",
      "completed",
      "verified",
      "approved",
      "credited",
      "pending",
      "pending_verification",
      "approval_pending",
      "received",
      "deposited",
      "collected",
    ].includes(payStatus)
  ) {
    return null;
  }

  if (Array.isArray(paymentHistory) && paymentHistory.length > 0) {
    const datedItems = paymentHistory
      .map((item: any, idx: number) => ({
        status: String(item?.status || "").trim().toLowerCase(),
        event: String(item?.event || "").trim().toLowerCase(),
        mode: String(item?.payment_choice || item?.payment_mode || defaultMode || "")
          .trim()
          .toLowerCase(),
        time:
          item?.timestamp || item?.created_at || item?.date
            ? new Date(item.timestamp || item.created_at || item.date).getTime()
            : NaN,
        idx,
      }))
      .sort((a, b) => {
        if (!Number.isNaN(a.time) && !Number.isNaN(b.time) && a.time !== b.time) {
          return b.time - a.time;
        }
        return b.idx - a.idx;
      });

    if (datedItems.length > 0 && (datedItems[0].status || datedItems[0].event)) {
      const latest = datedItems[0];
      if (latest.status === "bounced" || latest.event === "payment_bounced") {
        return "bounced";
      }
      if (
        (latest.status === "rejected" || latest.event === "payment_rejected") &&
        (latest.mode === "cash" || (!latest.mode && payStatus === "rejected"))
      ) {
        return "cash_rejected";
      }
      if (latest.status) {
        return null;
      }
    }
  }

  if (
    (payStatus === "rejected" || admStatus === "payment_rejected") &&
    (defaultMode === "cash" || !defaultMode)
  ) {
    return "cash_rejected";
  }

  if (Array.isArray(paymentHistory) && paymentHistory.length > 0) {
    if (
      paymentHistory.some(
        (item: any) =>
          String(item?.status || "").trim().toLowerCase() === "bounced" ||
          String(item?.event || "").trim().toLowerCase() === "payment_bounced"
      )
    ) {
      return "bounced";
    }
    if (
      paymentHistory.some((item: any) => {
        const st = String(item?.status || "").trim().toLowerCase();
        const ev = String(item?.event || "").trim().toLowerCase();
        const mode = String(item?.payment_choice || item?.payment_mode || defaultMode || "")
          .trim()
          .toLowerCase();
        return (st === "rejected" || ev === "payment_rejected") && mode === "cash";
      })
    ) {
      return "cash_rejected";
    }
  }

  return null;
}

/* ─── Reusable Payment History Card ────────────────────────── */
function PaymentHistoryCard({
  paymentHistory,
  fallbackRazorpayLink,
  alwaysRender = false,
}: {
  paymentHistory: any[];
  fallbackRazorpayLink?: string | null;
  alwaysRender?: boolean;
}) {
  const hasHistory = Array.isArray(paymentHistory) && paymentHistory.length > 0;
  if (!hasHistory && !fallbackRazorpayLink && !alwaysRender) {
    return null;
  }

  return (
    <SectionCard icon={History} title="Payment History & Transactions">
      <div className="space-y-4">
        {hasHistory ? (
          <div className="space-y-4">
            {paymentHistory.map((item: any, idx: number) => {
              const statusLower = String(item.status || "").toLowerCase();
              const isPending = statusLower === "pending" || !item.status;
              const isPaid =
                statusLower === "paid" ||
                statusLower === "success" ||
                statusLower === "completed" ||
                statusLower === "verified" ||
                statusLower === "approved" ||
                statusLower === "credited";
              const isBounced = statusLower === "bounced";
              const isRejected = statusLower === "rejected";
              const isFailed = statusLower === "failed" || isRejected || isBounced;
              const eventLabel =
                item.event === "payment_link_created"
                  ? "Online Payment Link Generated"
                  : item.event === "payment_received" || item.event === "paid"
                    ? "Payment Received & Confirmed"
                    : item.event === "proof_uploaded" || item.event === "payment_submitted"
                      ? "Payment Proof Submitted"
                      : item.event === "payment_bounced"
                        ? "Cheque Bounced"
                        : item.event === "payment_rejected"
                          ? "Payment Rejected"
                          : (item.event || "Payment Transaction").replace(/_/g, " ");

              const rzpLink = item.razorpay_payment_link || fallbackRazorpayLink;

              return (
                <div
                  key={idx}
                  className="rounded-2xl border p-4 sm:p-5 transition-all space-y-3.5"
                  style={{
                    background: isPaid
                      ? "rgba(16, 185, 129, 0.04)"
                      : isBounced || isFailed
                        ? "rgba(239, 68, 68, 0.04)"
                        : isPending
                          ? "rgba(245, 158, 11, 0.04)"
                          : T.card,
                    borderColor: isPaid
                      ? "rgba(16, 185, 129, 0.3)"
                      : isBounced || isFailed
                        ? "rgba(239, 68, 68, 0.35)"
                        : isPending
                          ? "rgba(245, 158, 11, 0.35)"
                          : T.border,
                  }}
                >
                  {/* Top row: event label, time, status */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/40">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          background: isPaid ? "rgba(16, 185, 129, 0.15)" : isPending ? "rgba(245, 158, 11, 0.15)" : "rgba(0,0,0,0.06)",
                        }}
                      >
                        {isPaid ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : rzpLink ? (
                          <Link2 className="w-4 h-4 text-amber-600" />
                        ) : (
                          <CreditCard className="w-4 h-4 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-foreground capitalize">
                          {eventLabel}
                        </h4>
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            {item.timestamp || item.created_at
                              ? new Date(item.timestamp || item.created_at).toLocaleString("en-IN", {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                  timeZone: "Asia/Kolkata",
                                })
                              : item.date || "—"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className={`self-start sm:self-auto text-xs font-semibold px-2.5 py-1 ${
                        isPaid
                          ? "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : isPending
                            ? "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/40 dark:text-amber-300"
                            : isFailed
                              ? "bg-rose-50 text-rose-800 border-rose-300"
                              : "bg-muted text-foreground"
                      }`}
                    >
                      {isPaid
                        ? "✅ Paid / Verified"
                        : isBounced
                          ? "⚠️ Cheque Bounced"
                          : isRejected
                            ? "❌ Payment Rejected"
                            : isPending
                              ? "⏳ Payment Pending"
                              : isFailed
                                ? "❌ Failed"
                                : (item.status || "Recorded")}
                    </Badge>
                  </div>

                  {/* Amount & Plan Row */}
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        Transaction Amount
                      </span>
                      <span className="text-xl sm:text-2xl font-black text-foreground" style={{ color: T.navy }}>
                        {formatCurrency(Number(item.amount || item.token_amount || 0))}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="px-2.5 py-1 rounded-md bg-muted/60 font-medium text-foreground">
                        {item.payment_type_display || item.payment_type || "Token Payment"}
                      </span>
                      <span className="px-2.5 py-1 rounded-md bg-muted/60 font-medium text-foreground capitalize">
                        Mode: {item.payment_choice_display || item.payment_choice || "Online"}
                      </span>
                    </div>
                  </div>

                  {/* Breakdown stat chips if available */}
                  {(item.total_fees != null || item.remaining_fees != null) && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2.5 rounded-xl bg-muted/30 border border-border/40 text-xs">
                      {item.total_fees != null && (
                        <div>
                          <span className="text-muted-foreground block text-[11px]">Total Course Fee</span>
                          <span className="font-semibold text-foreground">
                            {formatCurrency(Number(item.total_fees))}
                          </span>
                        </div>
                      )}
                      <div>
                        <span className="text-muted-foreground block text-[11px]">Payable / Token Amount</span>
                        <span className="font-semibold text-foreground">
                          {formatCurrency(Number(item.amount || item.token_amount || 0))}
                        </span>
                      </div>
                      {item.remaining_fees != null && (
                        <div>
                          <span className="text-muted-foreground block text-[11px]">Remaining Balance</span>
                          <span className="font-semibold text-amber-700 dark:text-amber-400">
                            {formatCurrency(Number(item.remaining_fees))}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Razorpay Online Link Box */}
                  {rzpLink && (
                    <div className="p-3 sm:p-3.5 rounded-xl bg-amber-500/10 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950 dark:text-amber-200">
                          <Link2 className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                          <span>Razorpay Payment Link</span>
                        </div>
                        {item.razorpay_payment_link_id && (
                          <span className="font-mono text-[11px] text-amber-800/80 dark:text-amber-300/80 block">
                            ID: {item.razorpay_payment_link_id}
                          </span>
                        )}
                      </div>

                      <a
                        href={rzpLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-black bg-amber-400 hover:bg-amber-500 shadow-sm transition-all shrink-0 cursor-pointer"
                      >
                        <span>{isPaid ? "View Payment Link" : "Pay with Razorpay"}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                  {/* Uploaded Receipt / Screenshot Proof */}
                  {(item.payment_screenshot || item.payment_proof) && (
                    <div className="flex items-center gap-2 pt-1 text-xs">
                      <Receipt className="w-4 h-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Receipt Proof:</span>
                      <a
                        href={item.payment_screenshot || item.payment_proof}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline font-semibold inline-flex items-center gap-1"
                      >
                        <span>View Document</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}

                  {/* Terms Note */}
                  {(item.terms_note || item.fee_terms_note) && (
                    <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2 leading-relaxed">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{item.terms_note || item.fee_terms_note}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : fallbackRazorpayLink ? (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950 dark:text-amber-200">
                <Link2 className="w-4 h-4 text-amber-700" />
                <span>Razorpay Payment Link</span>
              </div>
              <p className="text-xs text-amber-800">
                Online payment link generated for your admission fee.
              </p>
            </div>
            <a
              href={fallbackRazorpayLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-black bg-amber-400 hover:bg-amber-500 shadow-sm transition-all shrink-0 cursor-pointer"
            >
              <span>Pay with Razorpay</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <div className="p-8 text-center rounded-2xl bg-muted/20 border border-dashed border-border/60 text-muted-foreground space-y-2">
            <History className="w-8 h-8 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm font-semibold text-foreground">No Payment History Recorded Yet</p>
            <p className="text-xs max-w-md mx-auto">
              When a payment link is created or you submit a transaction receipt, your complete payment audit log will appear here.
            </p>
          </div>
        )}
      </div>
    </SectionCard>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */
export default function StudentAdmissionForm() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const admissionId = searchParams.get("id") || searchParams.get("admission_id") || "";

  const [savedAdmissionId, setSavedAdmissionId] = useState<string | null>(admissionId || null);

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);

  const handleCopyId = () => {
    const idToCopy = savedAdmissionId || admissionId;
    if (idToCopy) {
      navigator.clipboard.writeText(idToCopy);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
      toast.success("Admission ID copied to clipboard!");
    }
  };

  // Step 4: Payment proof & transaction state
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null);
  const [existingPaymentScreenshot, setExistingPaymentScreenshot] = useState<string | null>(null);
  const [transactionId, setTransactionId] = useState<string>("");
  const [paymentNote, setPaymentNote] = useState<string>("");
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [paymentSubmittedAt, setPaymentSubmittedAt] = useState<string>("");
  const [showProofGuide, setShowProofGuide] = useState<boolean>(true);
  const [isProofGuideModalOpen, setIsProofGuideModalOpen] = useState<boolean>(false);
  const [paymentHistory, setPaymentHistory] = useState<any[]>([]);
  const [paymentProofSubmitting, setPaymentProofSubmitting] = useState<boolean>(false);
  const [paymentProofSuccess, setPaymentProofSuccess] = useState<boolean>(false);
  const [razorpayPaymentLink, setRazorpayPaymentLink] = useState<string | null>(null);
  const [admissionStatus, setAdmissionStatus] = useState<string | null>(null);
  const [admissionStatusDisplay, setAdmissionStatusDisplay] = useState<string | null>(null);
  const [admissionPaymentStatus, setAdmissionPaymentStatus] = useState<string | null>(null);
  const [admissionPaymentChoice, setAdmissionPaymentChoice] = useState<string | null>(null);
  const [totalFeesAmount, setTotalFeesAmount] = useState<string | number | null>(null);
  const [remainingFeesAmount, setRemainingFeesAmount] = useState<string | number | null>(null);
  const [tokenTermsNote, setTokenTermsNote] = useState<string | null>(null);

  // SchoFee Finance integration state
  const [financeCourses, setFinanceCourses] = useState<SchoFeeCourse[]>([]);
  const [financeTenure, setFinanceTenure] = useState<number>(12);
  const [financeAdvanceEmis, setFinanceAdvanceEmis] = useState<number>(0);
  const [financeDownPayment, setFinanceDownPayment] = useState<number>(0);
  const [financeApplication, setFinanceApplication] = useState<FinanceApplication | null>(null);
  const [financeMonthPlans, setFinanceMonthPlans] = useState<SchoFeeMonthPlan[]>([]);
  const [fetchedFeePlans, setFetchedFeePlans] = useState<SchoFeeMonthPlan[]>([]);

  // Admission Entry & Resume Modal state
  const [isChoiceModalOpen, setIsChoiceModalOpen] = useState(!admissionId);
  const [entryMode, setEntryMode] = useState<"select" | "resume" | "autofetch">("select");
  const [inputAdmissionId, setInputAdmissionId] = useState(admissionId || "");
  const [autoFetchQuery, setAutoFetchQuery] = useState("");
  const [autoFetchLoading, setAutoFetchLoading] = useState(false);
  const [isIncompleteAdmission, setIsIncompleteAdmission] = useState<boolean>(Boolean(admissionId));
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [existingDocs, setExistingDocs] = useState<Record<string, string | null>>({});
  const [autofilledFields, setAutofilledFields] = useState<Record<string, boolean>>({});
  const [isSetupCompleted, setIsSetupCompleted] = useState<boolean>(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<string>>({});
  const [resumeError, setResumeError] = useState<string | undefined>(undefined);
  const [autoFetchError, setAutoFetchError] = useState<string | undefined>(undefined);
  const [incentiveMeta, setIncentiveMeta] = useState<IncentiveAttributionMeta>({
    requiresSchool: false,
    hasDefaultSchool: false,
  });

  const isStep2Completed = Boolean(isSetupCompleted);
  const [generatingPaymentLink, setGeneratingPaymentLink] = useState(false);

  const paymentRetryMode = useMemo(
    () =>
      getPaymentFailureRetryMode(
        admissionPaymentStatus,
        admissionStatus,
        paymentHistory,
        admissionPaymentChoice
      ),
    [admissionPaymentStatus, admissionStatus, paymentHistory, admissionPaymentChoice]
  );
  const isPaymentBounced = paymentRetryMode === "bounced";
  const isCashRejected = paymentRetryMode === "cash_rejected";
  const isPaymentRetryRequired = Boolean(paymentRetryMode);

  const isFieldLocked = (fieldKey: string) => {
    if (fieldKey === "consent") {
      return false;
    }
    if (fieldKey === "payment_mode" && (isPaymentRetryRequired || canChangePaymentMode)) {
      return false;
    }
    if (!isSetupCompleted) {
      return false;
    }
    if (STEP_2_FIELDS.includes(fieldKey)) {
      return true;
    }
    if (autofilledFields[fieldKey]) {
      return true;
    }
    if (STEP_1_FIELDS.includes(fieldKey)) {
      const val = (formData as any)[fieldKey];
      return val !== undefined && val !== null && String(val).trim() !== "";
    }
    return false;
  };

  const openSchoFeeLoanPage = (targetId: string) => {
    const params = new URLSearchParams({
      admissionId: targetId,
      tenure: String(financeTenure),
      advanceEmis: String(financeAdvanceEmis),
      downPayment: String(financeDownPayment),
    });
    navigate(`/insight/student/schofee-loan?${params.toString()}`);
  };

  const nextStep = () => {
    if (currentStep === 2 && formData.payment_type === "finance") {
      const targetId = String(savedAdmissionId || admissionId || "");
      if (targetId) {
        openSchoFeeLoanPage(targetId);
        return;
      }
    }
    setCurrentStep((p) => Math.min(p + 1, 4));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const prevStep = () => {
    if (currentStep === 4 && formData.payment_type === "finance") {
      const targetId = String(savedAdmissionId || admissionId || "");
      if (targetId) {
        openSchoFeeLoanPage(targetId);
        return;
      }
    }
    setCurrentStep((p) => Math.max(p - 1, 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Fetch locations dropdown
  const {
    options: locations,
    loading: locationsLoading,
    fetchOptions: fetchLocations,
  } = useDropdown("locations", false);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  // Fetch branches dropdown
  const {
    options: branches,
    loading: branchesLoading,
    fetchOptions: fetchBranches,
  } = useDropdown("branches", false);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  const { states: indianStates, loading: statesLoading } = useIndianStates();

  /* ─── Populate Fetched Data Helper (all strings in UPPERCASE) ─── */
  /* ─── Robust Date Formatter for HTML5 Date Inputs (YYYY-MM-DD) ─── */
  const formatToISODate = (dateVal: any): string => {
    if (!dateVal) return "";
    const str = String(dateVal).trim().split("T")[0].split(" ")[0];
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
    const dmyMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (dmyMatch) {
      const [, day, month, year] = dmyMatch;
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }
    const ymdMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (ymdMatch) {
      const [, year, month, day] = ymdMatch;
      return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    }
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().split("T")[0];
    }
    return "";
  };

  const applyFetchedData = (
    data: any,
    validAdmissionId?: string,
    targetStep?: number,
    showToast = true
  ) => {
    const validId = String(data.admission_id || data.id || validAdmissionId || "");
    if (validId) {
      setSavedAdmissionId(validId);
      setInputAdmissionId(validId);
      setIsIncompleteAdmission(true);
      setSearchParams({ id: validId });
    }

    // Retrieve cached inquiry from localStorage if any fields are missing from backend response
    const cleanStudentPhone = String(data.phone_student || "").replace(/\D/g, "");
    const cleanFatherPhone = String(data.phone_father || "").replace(/\D/g, "");
    const cacheKeys = [
      validId ? `inquiry_cache_id_${validId}` : null,
      data.lead ? `inquiry_cache_id_${data.lead}` : null,
      cleanStudentPhone ? `inquiry_cache_phone_${cleanStudentPhone}` : null,
      cleanStudentPhone.length >= 10 ? `inquiry_cache_phone_${cleanStudentPhone.slice(-10)}` : null,
      cleanFatherPhone ? `inquiry_cache_phone_${cleanFatherPhone}` : null,
      cleanFatherPhone.length >= 10 ? `inquiry_cache_phone_${cleanFatherPhone.slice(-10)}` : null,
      "latest_inquiry_data",
      "latest_admission_cache",
    ].filter(Boolean) as string[];

    let cached: any = null;
    for (const k of cacheKeys) {
      try {
        const raw = localStorage.getItem(k);
        if (raw) {
          cached = JSON.parse(raw);
          break;
        }
      } catch (e) {}
    }

    // Populate form data with uppercase transformation for text fields, merging backend data and cached inquiry
    setFormData((prev) => ({
      ...prev,
      form_type: data.form_type || cached?.form_type || prev.form_type,
      course: data.course || cached?.course || prev.course,
      group_module: data.group_module || cached?.group_module || prev.group_module,
      batch_attempt: data.batch_attempt || cached?.batch_attempt || prev.batch_attempt,
      attempt_year: data.attempt_year ? String(data.attempt_year) : (cached?.attempt_year ? String(cached.attempt_year) : prev.attempt_year),
      payment_type:
        data.payment_type || cached?.payment_type || prev.payment_type,
      payment_mode: data.payment_choice || data.payment_mode || cached?.payment_mode || prev.payment_mode || "online",
      cheque_no: data.cheque_no ? String(data.cheque_no).toUpperCase() : (cached?.cheque_no ? String(cached.cheque_no).toUpperCase() : ""),
      icsi_fees_payment: data.icsi_fees_payment || cached?.icsi_fees_payment || prev.icsi_fees_payment,
      fee_structure: data.fee_structure
        ? typeof data.fee_structure === "object"
          ? String(data.fee_structure.id || "")
          : String(data.fee_structure)
        : cached?.fee_structure ? String(cached.fee_structure) : prev.fee_structure,
      combo_offer: data.combo_offer !== undefined ? Boolean(data.combo_offer) : (cached?.combo_offer !== undefined ? Boolean(cached.combo_offer) : prev.combo_offer),
      first_name: (data.first_name || cached?.first_name || "") ? String(data.first_name || cached?.first_name).toUpperCase() : "",
      surname: (data.surname || cached?.surname || "") ? String(data.surname || cached?.surname).toUpperCase() : "",
      father_name: (data.father_name || cached?.father_name || "") ? String(data.father_name || cached?.father_name).toUpperCase() : "",
      mother_name: (
        data.mother_name ||
        data.mother ||
        data.mother_full_name ||
        data.motherName ||
        cached?.mother_name ||
        cached?.mother ||
        ""
      )
        ? String(
            data.mother_name ||
            data.mother ||
            data.mother_full_name ||
            data.motherName ||
            cached?.mother_name ||
            cached?.mother
          ).toUpperCase()
        : "",
      street: (data.street || cached?.street || "") ? String(data.street || cached?.street).toUpperCase() : "",
      city: (data.city || cached?.city || "") ? String(data.city || cached?.city).toUpperCase() : "",
      state: (data.state || cached?.state || "") ? String(data.state || cached?.state).toUpperCase() : "",
      pincode: (
        data.pincode ||
        data.postal_code ||
        data.zip_code ||
        data.pin ||
        data.pin_code ||
        data.pinCode ||
        cached?.pincode ||
        cached?.postal_code ||
        ""
      )
        ? String(
            data.pincode ||
            data.postal_code ||
            data.zip_code ||
            data.pin ||
            data.pin_code ||
            data.pinCode ||
            cached?.pincode ||
            cached?.postal_code
          ).toUpperCase()
        : "",
      country: (data.country || cached?.country || "INDIA") ? String(data.country || cached?.country || "INDIA").toUpperCase() : "INDIA",
      dob: formatToISODate(
        data.dob ||
        data.date_of_birth ||
        data.birth_date ||
        data.dateOfBirth ||
        cached?.dob ||
        cached?.date_of_birth
      ),
      category: data.category
        ? String(data.category).toLowerCase()
        : data.caste
        ? String(data.caste).toLowerCase()
        : cached?.category
        ? String(cached.category).toLowerCase()
        : "gen",
      phone_student: data.phone_student || cached?.phone_student || "",
      phone_father: data.phone_father || cached?.phone_father || "",
      phone_student_2:
        data.phone_student_2 ||
        data.phone_mother ||
        data.mother_phone ||
        data.phone_parent ||
        data.phone_student2 ||
        data.phoneStudent2 ||
        data.secondary_phone ||
        cached?.phone_student_2 ||
        cached?.phone_mother ||
        cached?.mother_phone ||
        "",
      email: (data.email || cached?.email || "") ? String(data.email || cached?.email).toLowerCase() : "",
      email_parent: (
        data.email_parent ||
        data.parent_email ||
        data.father_email ||
        data.mother_email ||
        data.emailParent ||
        data.parentEmail ||
        cached?.email_parent ||
        cached?.parent_email ||
        ""
      )
        ? String(
            data.email_parent ||
            data.parent_email ||
            data.father_email ||
            data.mother_email ||
            data.emailParent ||
            data.parentEmail ||
            cached?.email_parent ||
            cached?.parent_email
          ).toLowerCase()
        : "",
      qualification: data.qualification || cached?.qualification || prev.qualification,
      tenth_board: data.tenth_board || cached?.tenth_board || prev.tenth_board || "gseb",
      tenth_medium: data.tenth_medium || cached?.tenth_medium || prev.tenth_medium || "english",
      tenth_school: (data.tenth_school || cached?.tenth_school || "") ? String(data.tenth_school || cached?.tenth_school).toUpperCase() : "",
      tenth_percentage: data.tenth_percentage != null ? String(data.tenth_percentage) : (cached?.tenth_percentage != null ? String(cached.tenth_percentage) : ""),
      tenth_percentile: data.tenth_percentile != null ? String(data.tenth_percentile) : (cached?.tenth_percentile != null ? String(cached.tenth_percentile) : ""),
      twelfth_board: data.twelfth_board || cached?.twelfth_board || prev.twelfth_board || "gseb",
      twelfth_medium: data.twelfth_medium || cached?.twelfth_medium || prev.twelfth_medium || "english",
      twelfth_school: (data.twelfth_school || cached?.twelfth_school || "") ? String(data.twelfth_school || cached?.twelfth_school).toUpperCase() : "",
      tenth_coaching: (data.tenth_coaching || cached?.tenth_coaching || "") ? String(data.tenth_coaching || cached?.tenth_coaching).toUpperCase() : "",
      twelfth_coaching: (data.twelfth_coaching || cached?.twelfth_coaching || "") ? String(data.twelfth_coaching || cached?.twelfth_coaching).toUpperCase() : "",
      twelfth_percentage: data.twelfth_percentage != null ? String(data.twelfth_percentage) : (cached?.twelfth_percentage != null ? String(cached.twelfth_percentage) : ""),
      twelfth_percentile: data.twelfth_percentile != null ? String(data.twelfth_percentile) : (cached?.twelfth_percentile != null ? String(cached.twelfth_percentile) : ""),
      reference: data.reference || cached?.reference || prev.reference,
      reference_name: (data.reference_name || cached?.reference_name || "") ? String(data.reference_name || cached?.reference_name).toUpperCase() : "",
      inquiry_date: formatToISODate(data.inquiry_date || cached?.inquiry_date) || prev.inquiry_date,
      incentive_source: data.incentive_source
        ? typeof data.incentive_source === "object"
          ? String(data.incentive_source.id || "")
          : String(data.incentive_source)
        : cached?.incentive_source
          ? String(cached.incentive_source)
          : prev.incentive_source,
      school: data.school
        ? typeof data.school === "object"
          ? String(data.school.id || "")
          : String(data.school)
        : cached?.school
          ? String(cached.school)
          : prev.school,
      school_name_manual: data.school_name_manual || cached?.school_name_manual || prev.school_name_manual,
      tele_caller: data.tele_caller
        ? typeof data.tele_caller === "object"
          ? String(data.tele_caller.id || "")
          : String(data.tele_caller)
        : cached?.tele_caller
          ? String(cached.tele_caller)
          : prev.tele_caller,
      counsellor: data.counsellor
        ? typeof data.counsellor === "object"
          ? String(data.counsellor.id || "")
          : String(data.counsellor)
        : cached?.counsellor
          ? String(cached.counsellor)
          : prev.counsellor,
      sales_person: data.sales_person
        ? typeof data.sales_person === "object"
          ? String(data.sales_person.id || "")
          : String(data.sales_person)
        : cached?.sales_person
          ? String(cached.sales_person)
          : prev.sales_person,
      front_desk: data.front_desk
        ? typeof data.front_desk === "object"
          ? String(data.front_desk.id || "")
          : String(data.front_desk)
        : cached?.front_desk
          ? String(cached.front_desk)
          : prev.front_desk,
      // location: (data.location || cached?.location || "")
      //   ? String(data.location || cached?.location).toUpperCase()
      //   : data.branch?.name
      //   ? String(data.branch.name).toUpperCase()
      //   : "",
      branch: data.branch
        ? typeof data.branch === "object"
          ? String(data.branch.id || "")
          : String(data.branch)
        : cached?.branch ? String(cached.branch) : prev.branch || "",
      consent: data.consent !== undefined ? Boolean(data.consent) : true,
    }));

    // If backend was missing fields and we filled them from cached inquiry, sync to backend admission in background
    if (validId && cached) {
      const patchForm = new FormData();
      let hasUpdates = false;
      if (!data.mother_name && cached.mother_name) {
        patchForm.append("mother_name", cached.mother_name.toUpperCase());
        hasUpdates = true;
      }
      if (!data.dob && cached.dob) {
        const parsedDob = formatToISODate(cached.dob);
        if (parsedDob) {
          patchForm.append("dob", parsedDob);
          hasUpdates = true;
        }
      }
      if (!data.category && cached.category) {
        patchForm.append("category", cached.category.toLowerCase());
        hasUpdates = true;
      }
      if (!data.email_parent && cached.email_parent) {
        patchForm.append("email_parent", cached.email_parent.toLowerCase());
        hasUpdates = true;
      }
      if (!data.phone_student_2 && cached.phone_student_2) {
        patchForm.append("phone_student_2", cached.phone_student_2);
        hasUpdates = true;
      }
      if (!data.pincode && cached.pincode) {
        patchForm.append("pincode", cached.pincode.toUpperCase());
        hasUpdates = true;
      }

      if (hasUpdates) {
        axiosRequest({
          baseURL: import.meta.env.VITE_APP_BASE_URL,
          url: `/api/v1/admissions/${validId}/`,
          method: "PATCH",
          data: patchForm,
        }).catch((e) => console.warn("Background admission FormData patch failed:", e));
      }
    }

    // Populate existing documents if available
    setExistingDocs({
      doc_signature: data.doc_signature || null,
      doc_photo: data.doc_photo || null,
      doc_id_card: data.doc_id_card || null,
      doc_pan_card: data.doc_pan_card || null,
      doc_dob_certificate: data.doc_dob_certificate || null,
      doc_twelfth_receipt: data.doc_twelfth_receipt || null,
      doc_twelfth_marksheet: data.doc_twelfth_marksheet || null,
      doc_category_cert: data.doc_category_cert || null,
    });

    // Populate existing payment proof details if available
    // Do not autofill transaction_id and payment_note as requested
    if (data.payment_amount != null) setPaymentAmount(String(data.payment_amount));
    if (data.payment_submitted_at) setPaymentSubmittedAt(toISTDateTimeLocal(data.payment_submitted_at));
    if (data.payment_screenshot) {
      setExistingPaymentScreenshot(data.payment_screenshot);
      setPaymentProofSuccess(true);
    }
    if (Array.isArray(data.payment_history)) {
      setPaymentHistory(data.payment_history);
    }
    if (data.payment_type === "finance") {
      setRazorpayPaymentLink(null);
      if (Array.isArray(data.schofee_month_plans)) {
        setFinanceMonthPlans(data.schofee_month_plans);
      }
      const embeddedApp = data.finance_application || null;
      if (embeddedApp) {
        setFinanceApplication(embeddedApp);
        if (embeddedApp.number_of_emis) {
          setFinanceTenure(Number(embeddedApp.number_of_emis));
        }
      } else if (Array.isArray(data.schofee_month_plans) && data.schofee_month_plans.length > 0) {
        setFinanceTenure(Number(data.schofee_month_plans[0].months) || 12);
      }
      // Refresh live SchoFee finance application state when available
      const lookupId = data.admission_code || data.id || data.admission_id;
      if (lookupId) {
        financeService
          .getApplication(lookupId)
          .then((app) => {
            if (app) {
              setFinanceApplication(app);
              if (app.number_of_emis) setFinanceTenure(Number(app.number_of_emis));
            }
          })
          .catch(() => {
            // Keep embeddedApp if present; otherwise no SchoFee student/loan created yet
          });
      }
    } else if (data.razorpay_payment_link) {
      setRazorpayPaymentLink(data.razorpay_payment_link);
    }
    if (data.total_fees != null) setTotalFeesAmount(data.total_fees);
    if (data.remaining_fees != null) setRemainingFeesAmount(data.remaining_fees);
    if (data.status) setAdmissionStatus(data.status);
    if (data.status_display) setAdmissionStatusDisplay(data.status_display);
    const fetchedPaymentChoice =
      data.payment_choice || data.payment_mode || cached?.payment_mode || "";
    setAdmissionPaymentChoice(
      fetchedPaymentChoice ? String(fetchedPaymentChoice).toLowerCase() : null
    );
    setAdmissionPaymentStatus(
      data.payment_status ? String(data.payment_status).toLowerCase() : null
    );
    const terms = data.token_payment_terms_note || data.terms_note || data.fee_terms_note;
    if (terms) setTokenTermsNote(terms);

    const isAlreadyPastSetup = Boolean(
      data.status === "submitted" ||
      data.status === "confirmed" ||
      Boolean(data.payment_screenshot) ||
      Boolean(data.transaction_id) ||
      (Array.isArray(data.payment_history) && data.payment_history.length > 0)
    );

    if (isAlreadyPastSetup) {
      setIsSetupCompleted(true);
      const prefilled: Record<string, boolean> = {};
      [...STEP_1_FIELDS, ...STEP_2_FIELDS].forEach((key) => {
        const val = (data as any)[key] ?? (cached as any)?.[key];
        if (val !== undefined && val !== null && String(val).trim() !== "") {
          prefilled[key] = true;
        }
      });
      setAutofilledFields(prefilled);
    } else {
      setIsSetupCompleted(false);
      setAutofilledFields({});
    }

    const fetchedRetryMode = getPaymentFailureRetryMode(
      data.payment_status,
      data.status,
      data.payment_history,
      fetchedPaymentChoice
    );
    const fetchedRetryRequired = Boolean(fetchedRetryMode);
    if (fetchedRetryRequired) {
      setFormData((prev) => ({ ...prev, payment_mode: "" }));
    }
    const isFinalizedAdmission =
      data.status === "confirmed" || data.status === "enrolled" || data.status === "approved";

    if (targetStep !== undefined) {
      setCurrentStep(targetStep);
    } else if (fetchedRetryRequired && !isFinalizedAdmission) {
      setCurrentStep(2);
    } else {
      if (data.status === "submitted" || data.status === "confirmed") {
        setIsSubmitted(true);
        setShowSuccessScreen(true);
        setCurrentStep(4);
      } else if (data.doc_signature || data.doc_photo) {
        setIsSubmitted(true);
        setCurrentStep(4);
      } else if (data.payment_screenshot || data.transaction_id) {
        setCurrentStep(4);
      } else if (Array.isArray(data.payment_history) && data.payment_history.length > 0) {
        setCurrentStep(3);
      } else if (data.first_name) {
        setCurrentStep(1);
      }
    }

    setIsChoiceModalOpen(false);
    setEntryMode("select");

    if (showToast) {
      toast.success(
        validId
          ? `Admission #${validId} loaded successfully with details in capital!`
          : "Details loaded successfully in capital format!"
      );
    }
  };

  /* ─── Fetch Admission by Admission ID ────────────────────── */
  const loadAdmissionById = (idToLoad: string, showToast = true) => {
    const trimmedId = idToLoad.trim();
    if (!trimmedId) {
      const msg = "Please enter a valid Admission ID.";
      setResumeError(msg);
      toast.error(msg);
      return;
    }
    setResumeError(undefined);

    setLoadingExisting(true);
    dispatch({
      type: admissionActions.GET_ADMISSION_DETAIL,
      method: "GET",
      endPoint: API.ADMISSIONS.GET(trimmedId),
      auth: false,
      setLoading: (val: boolean) => setLoadingExisting(val),
      getResponse: async (res: any) => {
        let data = res?.data?.data || res?.data || res;
        if (!data || (!data.id && !data.admission_id && !data.first_name && !data.email)) {
          toast.error(`No admission record found for Admission ID #${trimmedId}`);
          return;
        }

        const validId = String(data.admission_id || data.id || trimmedId);

        // If any key step 1 fields are empty on the admission record, check if associated lead has them
        const isMissingFields =
          !data.mother_name ||
          !data.dob ||
          !data.phone_student_2 ||
          !data.email_parent ||
          !data.pincode;

        if (isMissingFields && data.lead) {
          try {
            const leadRes = await axiosRequest({
              baseURL: import.meta.env.VITE_APP_BASE_URL,
              url: API.LEADS.GET(data.lead),
              method: "GET",
            });
            const leadData = leadRes?.data?.data || leadRes?.data || leadRes;
            if (leadData) {
              data = { ...leadData, ...data };
            }
          } catch (e) {
            // ignore lead fetch error
          }
        }

        const stepParam = Number(searchParams.get("step"));
        const requestedStep = stepParam >= 1 && stepParam <= 4 ? stepParam : undefined;
        applyFetchedData(data, validId, requestedStep, showToast);
      },
      getError: (err: any) => {
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.detail ||
          err?.message ||
          `Failed to find Admission ID #${trimmedId}. Please check the Admission ID.`;
        toast.error(msg);
      },
    });
  };

  /* ─── Auto-Fetch by Phone, Lead/Inquiry ID, or Admission ID ─── */
  const handleAutoFetch = async (queryToSearch: string) => {
    const rawQuery = (queryToSearch || "").trim();
    if (!rawQuery) {
      const msg = "Please enter a Phone Number, Inquiry ID, or Admission ID.";
      setAutoFetchError(msg);
      toast.error(msg);
      return;
    }
    setAutoFetchError(undefined);

    setAutoFetchLoading(true);

    const isPhone = /^[0-9+()-\s]{10,}$/.test(rawQuery) && rawQuery.replace(/\D/g, "").length >= 10;
    const cleanPhone = rawQuery.replace(/\D/g, "");

    try {
      if (isPhone) {
        const clean10 = cleanPhone.slice(-10);

        // 1. Check local cache first
        const cachedRaw =
          localStorage.getItem(`inquiry_cache_phone_${cleanPhone}`) ||
          localStorage.getItem(`inquiry_cache_phone_${clean10}`);
        let cachedInquiry: any = null;
        if (cachedRaw) {
          try {
            cachedInquiry = JSON.parse(cachedRaw);
          } catch (e) {}
        }

        // 2. Look up admissions by student/father/mother phone from backend
        try {
          const phoneRes = await axiosRequest({
            baseURL: import.meta.env.VITE_APP_BASE_URL,
            url: API.ADMISSIONS.LIST,
            method: "GET",
          });
          const admissions = phoneRes?.data?.data || phoneRes?.data || [];
          if (Array.isArray(admissions) && admissions.length > 0) {
            const matchingAdmission = admissions.find((item: any) => {
              const sPhone = String(item.phone_student || "").replace(/\D/g, "");
              const fPhone = String(item.phone_father || "").replace(/\D/g, "");
              const mPhone = String(item.phone_student_2 || item.phone_mother || "").replace(/\D/g, "");
              return (
                (sPhone && (sPhone.endsWith(clean10) || clean10.endsWith(sPhone))) ||
                (fPhone && (fPhone.endsWith(clean10) || clean10.endsWith(fPhone))) ||
                (mPhone && (mPhone.endsWith(clean10) || clean10.endsWith(mPhone)))
              );
            });

            if (matchingAdmission) {
              const admissionIdToFetch = matchingAdmission.id || matchingAdmission.admission_id;
              const detailRes = await axiosRequest({
                baseURL: import.meta.env.VITE_APP_BASE_URL,
                url: API.ADMISSIONS.GET(admissionIdToFetch),
                method: "GET",
              });
              const detailData = detailRes?.data?.data || detailRes?.data || detailRes;
              applyFetchedData(detailData, String(admissionIdToFetch), 1, true);
              setAutoFetchLoading(false);
              return;
            }
          }
        } catch (apiErr) {
          console.warn("API lookup by phone failed, checking cache:", apiErr);
        }

        // 3. Fallback to cached inquiry
        if (cachedInquiry) {
          applyFetchedData(cachedInquiry, String(cachedInquiry.id || cachedInquiry.lead_id || ""), 1, true);
          setAutoFetchLoading(false);
          return;
        }

        toast.error(`No existing inquiry or admission found for phone ${cleanPhone}.`);
        setAutoFetchLoading(false);
        return;
      }

      // 2. Query by ID: Check Admission endpoint first, fallback to Lead / Inquiry endpoint, then cache
      try {
        const admRes = await axiosRequest({
          baseURL: import.meta.env.VITE_APP_BASE_URL,
          url: API.ADMISSIONS.GET(rawQuery),
          method: "GET",
        });
        const admData = admRes?.data?.data || admRes?.data || admRes;
        if (admData && (admData.id || admData.admission_id || admData.first_name)) {
          applyFetchedData(admData, String(rawQuery), 1, true);
          setAutoFetchLoading(false);
          return;
        }
      } catch (admErr: any) {
        // Try Lead/Inquiry endpoint
        try {
          const leadRes = await axiosRequest({
            baseURL: import.meta.env.VITE_APP_BASE_URL,
            url: API.LEADS.GET(rawQuery),
            method: "GET",
          });
          const leadData = leadRes?.data?.data || leadRes?.data || leadRes;
          if (leadData && (leadData.id || leadData.first_name)) {
            applyFetchedData(
              leadData,
              String(leadData.admission || leadData.admission_id || rawQuery),
              1,
              true
            );
            setAutoFetchLoading(false);
            return;
          }
        } catch (leadErr: any) {
          // Check local cache
          const cachedRaw = localStorage.getItem(`inquiry_cache_id_${rawQuery}`);
          if (cachedRaw) {
            try {
              const cachedData = JSON.parse(cachedRaw);
              applyFetchedData(cachedData, String(rawQuery), 1, true);
              setAutoFetchLoading(false);
              return;
            } catch (e) {}
          }
        }
      }

      toast.error(`No inquiry or admission found for ID #${rawQuery}.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to fetch details. Please verify your query.");
    } finally {
      setAutoFetchLoading(false);
    }
  };

  // If admission ID, phone, or inquiry ID is in URL on mount, auto-load it
  useEffect(() => {
    const phoneParam = searchParams.get("phone");
    const inqParam = searchParams.get("inquiry_id") || searchParams.get("lead_id");
    const admParam = searchParams.get("id") || searchParams.get("admission_id");

    if (admParam) {
      loadAdmissionById(admParam, false);
    } else if (phoneParam) {
      handleAutoFetch(phoneParam);
    } else if (inqParam) {
      handleAutoFetch(inqParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Step 0.1: Fetch supported SchoFee finance courses
  useEffect(() => {
    financeService
      .getCourses()
      .then((list) => setFinanceCourses(list))
      .catch(() => {
        // Silent fallback to default 24-month tenure
      });
  }, []);

  /* ─── Start Fresh New Admission Form ───────────────────────── */
  const handleStartNewAdmission = () => {
    setFormData({
      form_type: "admission",
      course: "cseet",
      group_module: "full",
      batch_attempt: "june",
      attempt_year: new Date().getFullYear().toString(),
      payment_type: "full_payment",
      payment_mode: "online",
      cheque_no: "",
      icsi_fees_payment: "pay_yourself",
      fee_structure: "",
      combo_offer: false,
      first_name: "",
      surname: "",
      father_name: "",
      mother_name: "",
      street: "",
      city: "",
      state: "",
      pincode: "",
      country: "INDIA",
      dob: "",
      category: "gen",
      phone_student: "",
      phone_father: "",
      phone_student_2: "",
      email: "",
      email_parent: "",
      qualification: "appearing_12",
      tenth_board: "gseb",
      tenth_medium: "english",
      tenth_school: "",
      tenth_percentage: "",
      tenth_percentile: "",
      twelfth_board: "gseb",
      twelfth_medium: "english",
      twelfth_school: "",
      tenth_coaching: "",
      twelfth_coaching: "",
      twelfth_percentage: "",
      twelfth_percentile: "",
      reference: "google",
      reference_name: "",
      inquiry_date: new Date().toISOString().split("T")[0],
      incentive_source: "",
      school: "",
      school_name_manual: "",
      tele_caller: "",
      counsellor: "",
      sales_person: "",
      front_desk: "",
      // location: "",
      branch: "",
      consent: true,
    });
    setSavedAdmissionId(null);
    setInputAdmissionId("");
    setIsIncompleteAdmission(false);
    setSearchParams({});
    setCurrentStep(1);
    setIsSubmitted(false);
    setShowSuccessScreen(false);
    setExistingDocs({});
    setDocSignature(null);
    setDocPhoto(null);
    setDocIdCard(null);
    setDocPanCard(null);
    setDocDobCertificate(null);
    setDoc12thReceipt(null);
    setDoc12thMarkSheet(null);
    setDocCategoryCertificate(null);
    setPaymentScreenshot(null);
    setExistingPaymentScreenshot(null);
    setTransactionId("");
    setPaymentNote("");
    setPaymentAmount("");
    setPaymentSubmittedAt("");
    setPaymentHistory([]);
    setPaymentProofSubmitting(false);
    setPaymentProofSuccess(false);
    setRazorpayPaymentLink(null);
    setAdmissionStatus(null);
    setAdmissionStatusDisplay(null);
    setAdmissionPaymentStatus(null);
    setTotalFeesAmount(null);
    setRemainingFeesAmount(null);
    setTokenTermsNote(null);
    setIsSetupCompleted(false);
    setAutofilledFields({});
    setIsChoiceModalOpen(false);
    setEntryMode("select");
    setFinanceTenure(12);
    setFinanceAdvanceEmis(0);
    setFinanceDownPayment(0);
    setFinanceApplication(null);
    setFinanceMonthPlans([]);
    setFetchedFeePlans([]);
    setFieldErrors({});
    setResumeError(undefined);
    setAutoFetchError(undefined);
    toast.info("Starting fresh New Admission Form");
  };

  const handleValidatedFileSelect = (
    setter: (f: File | null) => void,
    errorKey: string,
    file: File | null
  ) => {
    if (!file) {
      setter(null);
      setFieldErrors((prev) => ({ ...prev, [errorKey]: undefined }));
      return;
    }
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];
    if (!allowedTypes.includes(file.type) && !/\.(jpe?g|png|webp|pdf)$/i.test(file.name)) {
      const msg = "Only JPG, PNG, WEBP, or PDF files are allowed.";
      setFieldErrors((prev) => ({ ...prev, [errorKey]: msg }));
      toast.error(msg);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      const msg = "File size must not exceed 10MB.";
      setFieldErrors((prev) => ({ ...prev, [errorKey]: msg }));
      toast.error(msg);
      return;
    }
    setter(file);
    setFieldErrors((prev) => ({ ...prev, [errorKey]: undefined }));
  };

  /* ─── Document state ──────────────────────────────────────── */
  const [docSignature, setDocSignature] = useState<File | null>(null);
  const [docPhoto, setDocPhoto] = useState<File | null>(null);
  const [docIdCard, setDocIdCard] = useState<File | null>(null);
  const [docPanCard, setDocPanCard] = useState<File | null>(null);
  const [docDobCertificate, setDocDobCertificate] = useState<File | null>(null);
  const [doc12thReceipt, setDoc12thReceipt] = useState<File | null>(null);
  const [doc12thMarkSheet, setDoc12thMarkSheet] = useState<File | null>(null);
  const [docCategoryCertificate, setDocCategoryCertificate] = useState<File | null>(null);

  /* ─── Form state ──────────────────────────────────────────── */
  const [formData, setFormData] = useState({
    form_type: "admission",
    course: "cseet",
    group_module: "module_1",
    batch_attempt: "june",
    attempt_year: new Date().getFullYear().toString(),
    payment_type: "full_payment",
    payment_mode: "online",
    cheque_no: "",
    icsi_fees_payment: "pay_yourself",
    fee_structure: "",
    combo_offer: false,
    first_name: "",
    surname: "",
    father_name: "",
    mother_name: "",
    street: "",
    city: "",
    state: "",
    pincode: "",
    country: "INDIA",
    dob: "",
    category: "gen",
    phone_student: "",
    phone_father: "",
    phone_student_2: "",
    email: "",
    email_parent: "",
    qualification: "appearing_12",
    tenth_board: "gseb",
    tenth_medium: "english",
    tenth_school: "",
    tenth_percentage: "",
    tenth_percentile: "",
    twelfth_board: "gseb",
    twelfth_medium: "english",
    twelfth_school: "",
    tenth_coaching: "",
    twelfth_coaching: "",
    twelfth_percentage: "",
    twelfth_percentile: "",
    reference: "google",
    reference_name: "",
    inquiry_date: new Date().toISOString().split("T")[0],
    incentive_source: "",
    school: "",
    school_name_manual: "",
    tele_caller: "",
    counsellor: "",
    sales_person: "",
    front_desk: "",
    // location: "",
    branch: "",
    consent: true,
  });

  const isPaymentAlreadyApproved =
    ["paid", "approved", "verified", "captured", "completed"].includes(
      String(admissionPaymentStatus || "").toLowerCase()
    ) ||
    ["confirmed", "enrolled", "approved"].includes(
      String(admissionStatus || "").toLowerCase()
    );
  const canChangePaymentMode =
    (formData.payment_type === "token" || formData.payment_type === "full_payment") &&
    !isPaymentAlreadyApproved;
  const paymentModeChanged =
    isStep2Completed &&
    canChangePaymentMode &&
    Boolean(formData.payment_mode) &&
    formData.payment_mode.toLowerCase() !== String(admissionPaymentChoice || "").toLowerCase();

  const { cities: indianCities, loading: citiesLoading } = useIndianCities(
    formData.state,
    indianStates
  );
  const [manualState, setManualState] = useState(false);
  const [manualCity, setManualCity] = useState(false);

  // Match SchoFee course for max EMI cap
  const matchedFinanceCourse = useMemo(() => {
    if (!financeCourses.length) return null;
    return (
      financeCourses.find(
        (c) =>
          c.is_active &&
          (c.local_course_slug === formData.course ||
            c.schofee_course_name?.toLowerCase().includes(formData.course?.toLowerCase()))
      ) ||
      financeCourses[0] ||
      null
    );
  }, [financeCourses, formData.course]);

  const handleChange = (field: string, value: string | boolean) => {
    if (isFieldLocked(field)) return;

    let processedValue = value;
    if (typeof value === "string") {
      if (field === "phone_student" || field === "phone_father" || field === "phone_student_2") {
        processedValue = sanitizePhone(value);
      } else if (field === "pincode") {
        processedValue = sanitizePincode(value);
      } else if (
        field === "tenth_percentage" ||
        field === "tenth_percentile" ||
        field === "twelfth_percentage" ||
        field === "twelfth_percentile"
      ) {
        processedValue = sanitizeDecimal(value, 2);
      } else if (field === "email" || field === "email_parent") {
        processedValue = value.toLowerCase();
      } else {
        const preserveCaseFields = [
          "course", "group_module", "batch_attempt", "qualification",
          "tenth_medium", "tenth_board", "twelfth_medium", "twelfth_board", "category", "reference", "branch",
          "dob", "inquiry_date", "payment_type", "payment_mode", "icsi_fees_payment",
          "fee_structure", "attempt_year",
          "incentive_source", "school", "school_name_manual", "tele_caller", "counsellor", "sales_person", "front_desk"
        ];
        if (!preserveCaseFields.includes(field)) {
          processedValue = value.toUpperCase();
        }
      }
    }

    setFormData((prev) => {
      const updated = { ...prev, [field]: processedValue };
      if (field === "state" && String(processedValue) !== prev.state) {
        updated.city = "";
      }
      if (field === "payment_type" && processedValue === "token" && !prev.payment_mode) {
        updated.payment_mode = "online";
      }
      const effectiveCourse =
        field === "qualification" && !isStep2Completed && !autofilledFields.course
          ? getDefaultCourseForQualification(String(processedValue))
          : field === "course"
          ? String(processedValue)
          : null;

      if (effectiveCourse) {
        updated.course = effectiveCourse;
        if (effectiveCourse === "cseet") {
          updated.group_module = "full";
          if (!["june", "oct", "feb"].includes(prev.batch_attempt)) {
            updated.batch_attempt = "june";
          }
        } else if (effectiveCourse === "cs_executive" || effectiveCourse === "cs_professional") {
          updated.combo_offer = false;
          updated.group_module = "module_1";
          if (!["june", "dec"].includes(prev.batch_attempt)) {
            updated.batch_attempt = "june";
          }
        } else {
          updated.combo_offer = false;
        }
      }
      return updated;
    });

    if (
      fieldErrors[field] ||
      (field === "qualification" && fieldErrors.course) ||
      (field === "state" && fieldErrors.city)
    ) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: undefined,
        ...(field === "qualification" ? { course: undefined } : {}),
        ...(field === "state" ? { city: undefined } : {}),
      }));
    }
  };

  useEffect(() => {
    if (isPaymentBounced && formData.payment_mode === "cheque") {
      setFormData((prev) => ({ ...prev, payment_mode: "" }));
    }
  }, [isPaymentBounced, formData.payment_mode]);

  useEffect(() => {
    if (isStep2Completed || autofilledFields.group_module) return;
    setFormData((prev) => {
      if (prev.course === "cseet") {
        return prev.group_module === "full" ? prev : { ...prev, group_module: "full" };
      }
      if (prev.group_module === "full") {
        return { ...prev, group_module: "module_1" };
      }
      return prev;
    });
  }, [formData.course, isStep2Completed, autofilledFields.group_module]);

  /* ─── Auto-set Course based on Qualification ───────────────── */
  useEffect(() => {
    if (isStep2Completed || autofilledFields.course) return;
    setFormData((prev) => {
      const newCourse = getDefaultCourseForQualification(prev.qualification);
      return newCourse && newCourse !== prev.course ? { ...prev, course: newCourse } : prev;
    });
  }, [formData.qualification, isStep2Completed, autofilledFields.course]);

  const availableYears = getAvailableYears(formData.course, formData.batch_attempt, formData.group_module);

  // Keep attempt_year valid
  useEffect(() => {
    if (!availableYears.includes(formData.attempt_year)) {
      handleChange("attempt_year", availableYears[0]);
    }
  }, [availableYears, formData.attempt_year]);

  /* ─── Fee Structure Helper Calculations ───────────────────────── */
  const getInstituteFee = (fee: FeesStructure | null, course: string, groupModule: string): number => {
    if (!fee) return 0;

    if (course === "cseet") {
      return Number(fee.total_amount || fee.institute_fees_all_modules || 0);
    }

    if (groupModule === "both" || groupModule === "all") {
      return Number(
        fee.institute_fees_all_modules ||
        fee.institute_fees_both_modules ||
        fee.total_amount ||
        0
      );
    }

    if (groupModule === "module_1") {
      const m1 = Number(fee.institute_fees_module_1 || 0);
      if (m1 > 0) return m1;
      if (
        fee.group_module === "module_1" ||
        (fee.name && /module\s*1|module_1/i.test(fee.name))
      ) {
        return Number(fee.total_amount || fee.institute_fees_all_modules || 0);
      }
      return Number(fee.total_amount || 0);
    }

    if (groupModule === "module_2") {
      const m2 = Number(fee.institute_fees_module_2 || 0);
      if (m2 > 0) return m2;
      if (
        fee.group_module === "module_2" ||
        (fee.name && /module\s*2|module_2/i.test(fee.name))
      ) {
        return Number(fee.total_amount || fee.institute_fees_all_modules || 0);
      }
      return Number(fee.total_amount || 0);
    }

    if (groupModule === "module_3") {
      const m3 = Number(fee.institute_fees_module_3 || 0);
      if (m3 > 0) return m3;
      if (
        fee.group_module === "module_3" ||
        (fee.name && /module\s*3|module_3/i.test(fee.name))
      ) {
        return Number(fee.total_amount || fee.institute_fees_all_modules || 0);
      }
      return Number(fee.total_amount || 0);
    }

    if (groupModule === "module_4") {
      const m4 = Number(fee.institute_fees_module_4 || 0);
      if (m4 > 0) return m4;
      if (
        fee.group_module === "module_4" ||
        (fee.name && /module\s*4|module_4/i.test(fee.name))
      ) {
        return Number(fee.total_amount || fee.institute_fees_all_modules || 0);
      }
      return Number(fee.total_amount || 0);
    }

    if (groupModule === "module_5") {
      const m5 = Number(fee.institute_fees_module_5 || 0);
      if (m5 > 0) return m5;
      if (
        fee.group_module === "module_5" ||
        (fee.name && /module\s*5|module_5/i.test(fee.name))
      ) {
        return Number(fee.total_amount || fee.institute_fees_all_modules || 0);
      }
      return Number(fee.total_amount || 0);
    }

    return Number(fee.total_amount || 0);
  };

  /** Applies the 50% ICSI fee concession in UI for SC/ST students. */
  const applyIcsiCategoryConcession = (
    amount: number,
    category: string = formData.category
  ): number => (category === "sc_st" ? Math.round(amount * 50) / 100 : amount);

  const getRawIcsiRegFees = (
    fee: FeesStructure | null,
    qualification: string,
    course: string,
    candidates: FeesStructure[] = []
  ): number => {
    if (!fee) return 0;
    const field:
      | "icsi_registration_fees"
      | "icsi_registration_fees_via_cseet"
      | "icsi_registration_fees_direct"
      | null =
      course === "cseet" || course === "cs_professional"
        ? "icsi_registration_fees"
        : course === "cs_executive" && qualification === "cseet_pass"
          ? "icsi_registration_fees_via_cseet"
          : course === "cs_executive" && ["graduate", "post_graduate"].includes(qualification)
            ? "icsi_registration_fees_direct"
            : null;
    if (!field) return 0;
    const val = Number(fee[field] || 0);
    if (val > 0) return val;
    const fallback = candidates.find((c) => Number(c[field] || 0) > 0);
    return Number(fallback?.[field] || 0);
  };

  const getIcsiRegFees = (
    fee: FeesStructure | null,
    qualification: string,
    course: string,
    candidates: FeesStructure[] = []
  ): number =>
    applyIcsiCategoryConcession(getRawIcsiRegFees(fee, qualification, course, candidates));

  const getIcsiExamFees = (
    fee: FeesStructure | null,
    candidates: FeesStructure[] = []
  ): number => {
    if (!fee) return 0;
    const val = Number(fee.icsi_exam_fees || 0);
    const baseFee =
      val > 0
        ? val
        : Number(candidates.find((c) => Number(c.icsi_exam_fees || 0) > 0)?.icsi_exam_fees || 0);
    return applyIcsiCategoryConcession(baseFee);
  };

  const [feeStructuresList, setFeeStructuresList] = useState<FeesStructure[]>([]);
  const [feeCandidates, setFeeCandidates] = useState<FeesStructure[]>([]);
  const [matchedFee, setMatchedFee] = useState<FeesStructure | null>(null);
  const [loadingFees, setLoadingFees] = useState(false);

  /* ─── Fetch Fee Structures ───────────────────────────────────── */
  useEffect(() => {
    let isMounted = true;

    const fetchFees = async () => {
      try {
        setLoadingFees(true);
        const response = await axiosRequest({
          baseURL: import.meta.env.VITE_APP_BASE_URL,
          url: API.FEES.STRUCTURES,
          method: "GET",
        });

        if (!isMounted) return;

        const data: FeesStructure[] =
          response.data?.data ||
          response.data?.results ||
          (Array.isArray(response.data) ? response.data : []);

        setFeeStructuresList(data);
      } catch (error) {
        if (isMounted) {
          console.error("Failed to fetch fees", error);
        }
      } finally {
        if (isMounted) {
          setLoadingFees(false);
        }
      }
    };

    fetchFees();

    return () => {
      isMounted = false;
    };
  }, []);

  /* ─── Filter & Match Fee Structure Based on Form State ───────── */
  useEffect(() => {
    if (!feeStructuresList || feeStructuresList.length === 0) {
      setMatchedFee(null);
      setFeeCandidates([]);
      return;
    }

    const courseKey = formData.course.toLowerCase().replace(/_/g, " ");
    const attemptKey = (formData.batch_attempt || "").toLowerCase();
    const yearKey = String(formData.attempt_year || "");
    const isComboSelected = formData.course === "cseet" && Boolean(formData.combo_offer);

    const candidates = feeStructuresList.filter((fs) => {
      if (!fs.is_active) return false;

      // Filter combo vs regular structures for CSEET
      if (formData.course === "cseet") {
        const isFsCombo = Boolean(fs.is_combo) || Boolean(fs.name && /combo/i.test(fs.name));
        if (isComboSelected && !isFsCombo) return false;
        if (!isComboSelected && isFsCombo) return false;
      }

      const levelName = (fs.level_name || "").toLowerCase();
      const fsName = (fs.name || "").toLowerCase();

      const levelMatch =
        levelName.includes(courseKey) ||
        fsName.includes(courseKey) ||
        (formData.course === "cs_executive" &&
          (levelName.includes("executive") || fsName.includes("executive"))) ||
        (formData.course === "cs_professional" &&
          (levelName.includes("professional") || fsName.includes("professional"))) ||
        (formData.course === "cseet" &&
          (levelName.includes("cseet") || fsName.includes("cseet")));

      if (!levelMatch) return false;

      const attemptVal = (fs.attempt || "").toLowerCase();
      const attemptDisplay = (fs.attempt_display || "").toLowerCase();
      const attemptMatch =
        attemptVal === attemptKey ||
        attemptDisplay === attemptKey ||
        fsName.includes(attemptKey);

      if (!attemptMatch) return false;

      const yearMatch =
        String(fs.year || "") === yearKey ||
        fsName.includes(yearKey);

      return yearMatch;
    });

    setFeeCandidates(candidates);

    if (candidates.length === 0) {
      setMatchedFee(null);
      return;
    }

    let match: FeesStructure | null = null;

    if (formData.course === "cseet") {
      if (isComboSelected) {
        match =
          candidates.find(
            (fs) => Boolean(fs.is_combo) || Boolean(fs.name && /combo/i.test(fs.name))
          ) || candidates[0];
      } else {
        match =
          candidates.find(
            (fs) =>
              !fs.is_combo &&
              (!fs.group_module ||
                fs.group_module === "" ||
                fs.group_module === "full" ||
                fs.group_module === "all")
          ) || candidates[0];
      }
    } else {
      const group = formData.group_module; // "both", "module_1", "module_2"

      if (group === "both" || group === "all") {
        match =
          candidates.find(
            (fs) =>
              fs.group_module === "all" ||
              fs.group_module === "both" ||
              (fs.name && /both|all\s*module/i.test(fs.name))
          ) ||
          candidates.find(
            (fs) =>
              Number(fs.institute_fees_all_modules || fs.institute_fees_both_modules || 0) > 0
          ) ||
          candidates[0];
      } else if (group.startsWith("module_")) {
        const modKey = `institute_fees_${group}` as keyof FeesStructure;
        match =
          candidates.find(
            (fs) =>
              fs.group_module === group ||
              (fs.name && new RegExp(group.replace("_", "\\s*"), "i").test(fs.name))
          ) ||
          candidates.find((fs) => Number((fs as any)[modKey] || 0) > 0) ||
          candidates[0];
      } else {
        match = candidates.find((fs) => fs.group_module === group) || candidates[0];
      }
    }

    setMatchedFee(match || null);
    setFormData((prev) => ({
      ...prev,
      fee_structure: match?.id ? String(match.id) : "",
    }));
  }, [
    feeStructuresList,
    formData.course,
    formData.combo_offer,
    formData.batch_attempt,
    formData.attempt_year,
    formData.group_module,
  ]);

  /* ─── Auto-populate fixed Payment Amount & default IST Payment Date on Step 3 ─── */
  useEffect(() => {
    if (currentStep === 3) {
      if (!paymentSubmittedAt) {
        setPaymentSubmittedAt(toISTDateTimeLocal());
      }
      const instFee = getInstituteFee(matchedFee, formData.course, formData.group_module);
      const tokenAmt = Number(matchedFee?.token_amount || 0);
      if (formData.payment_type === "token" && tokenAmt > 0) {
        if (!paymentAmount || paymentAmount !== String(tokenAmt)) {
          setPaymentAmount(String(tokenAmt));
        }
      } else if (formData.payment_type === "full_payment" && instFee > 0) {
        if (!paymentAmount || paymentAmount !== String(instFee)) {
          setPaymentAmount(String(instFee));
        }
      }
    }
  }, [currentStep, matchedFee, formData.course, formData.group_module, formData.payment_type]);

  const comboFutureBatchPreview = useMemo(() => {
    if (formData.course !== "cseet" || !formData.combo_offer) return null;
    const attempt = (formData.batch_attempt || "june").toLowerCase();
    const curYear = parseInt(String(formData.attempt_year || new Date().getFullYear()), 10) || new Date().getFullYear();

    if (attempt === "june") {
      return { attempt: "June", year: curYear + 1 };
    } else if (attempt === "oct" || attempt === "feb") {
      return { attempt: "December", year: curYear };
    } else if (attempt === "dec") {
      return { attempt: "December", year: curYear + 1 };
    }
    return { attempt: "June", year: curYear + 1 };
  }, [formData.course, formData.combo_offer, formData.batch_attempt, formData.attempt_year]);

interface ModuleOption {
  value: string;
  label: string;
}

  /* ─── Available Modules based on Course & Fee Structures ─────── */
  const availableModuleOptions: ModuleOption[] = useMemo<ModuleOption[]>(() => {
    if (formData.course === "cseet") {
      return [{ value: "full", label: "Full Syllabus" }];
    }

    const courseKey = formData.course.toLowerCase().replace(/_/g, " ");
    const attemptKey = (formData.batch_attempt || "").toLowerCase();
    const yearKey = String(formData.attempt_year || "");

    // 1. Look for active fee structures matching course, attempt, and year
    const exactCandidates = feeStructuresList.filter((fs) => {
      if (!fs.is_active) return false;
      const levelName = (fs.level_name || "").toLowerCase();
      const fsName = (fs.name || "").toLowerCase();
      const levelMatch =
        levelName.includes(courseKey) ||
        fsName.includes(courseKey) ||
        (formData.course === "cs_executive" &&
          (levelName.includes("executive") || fsName.includes("executive"))) ||
        (formData.course === "cs_professional" &&
          (levelName.includes("professional") || fsName.includes("professional")));

      if (!levelMatch) return false;

      const attemptVal = (fs.attempt || "").toLowerCase();
      const attemptDisplay = (fs.attempt_display || "").toLowerCase();
      const attemptMatch =
        attemptVal === attemptKey ||
        attemptDisplay === attemptKey ||
        fsName.includes(attemptKey);
      if (!attemptMatch) return false;

      const yearMatch = String(fs.year || "") === yearKey || fsName.includes(yearKey);
      return yearMatch;
    });

    // 2. Fallback to any active fee structures for this course
    const relevantStructures =
      exactCandidates.length > 0
        ? exactCandidates
        : feeStructuresList.filter((fs) => {
            if (!fs.is_active) return false;
            const levelName = (fs.level_name || "").toLowerCase();
            const fsName = (fs.name || "").toLowerCase();
            return (
              levelName.includes(courseKey) ||
              fsName.includes(courseKey) ||
              (formData.course === "cs_executive" &&
                (levelName.includes("executive") || fsName.includes("executive"))) ||
              (formData.course === "cs_professional" &&
                (levelName.includes("professional") || fsName.includes("professional")))
            );
          });

    // 3. Detect which module numbers exist in the fee structures
    const detectedModules: number[] = [];
    for (let i = 1; i <= 5; i++) {
      const hasModule = relevantStructures.some((fs) => {
        const fee = Number((fs as any)[`institute_fees_module_${i}`] || 0);
        if (fee > 0) return true;
        if (fs.group_module === `module_${i}`) return true;
        if (fs.name && new RegExp(`module\\s*${i}|module_${i}`, "i").test(fs.name)) return true;
        if (typeof fs.modules_count === "number" && fs.modules_count >= i) return true;
        return false;
      });
      if (hasModule) {
        detectedModules.push(i);
      }
    }

    // Default module numbers if no modules configured in fee structure yet
    const moduleNumbers =
      detectedModules.length > 0
        ? detectedModules
        : formData.course === "cs_executive"
        ? [1, 2]
        : formData.course === "cs_professional"
        ? [1, 2]
        : [1, 2];

    const options: ModuleOption[] = [];

    // Aggregate option for all / both modules
    if (moduleNumbers.length > 1) {
      if (moduleNumbers.length === 2) {
        options.push({ value: "both", label: "Both Modules" });
      } else {
        options.push({ value: "both", label: `All Modules (${moduleNumbers.length} Modules)` });
      }
    }

    // Individual module options
    moduleNumbers.forEach((num) => {
      options.push({ value: `module_${num}`, label: `Module ${num}` });
    });

    return options;
  }, [
    formData.course,
    formData.batch_attempt,
    formData.attempt_year,
    feeStructuresList,
  ]);

  const detectedModuleCount = useMemo(() => {
    const modOpts = availableModuleOptions.filter((opt: ModuleOption) => opt.value.startsWith("module_"));
    return modOpts.length > 0 ? modOpts.length : 2;
  }, [availableModuleOptions]);

  // Fetch month-wise SchoFee fee structure plans whenever finance is selected
  useEffect(() => {
    if (formData.payment_type !== "finance" || !matchedFee?.id) {
      setFetchedFeePlans([]);
      return;
    }
    const embedded =
      (Array.isArray(matchedFee.month_plans) && matchedFee.month_plans) ||
      (Array.isArray(matchedFee.schofee_month_plans) && matchedFee.schofee_month_plans) ||
      [];
    if (embedded.length > 0) {
      setFetchedFeePlans(embedded);
    }
    let cancelled = false;
    financeService
      .getFeeStructureSchoFeePlans(matchedFee.id)
      .then((res) => {
        if (cancelled) return;
        const plans = res?.month_plans || res?.results;
        if (Array.isArray(plans) && plans.length > 0) {
          setFetchedFeePlans(plans);
        }
      })
      .catch(() => {
        // Fallback to embedded or locally calculated plans
      });
    return () => {
      cancelled = true;
    };
  }, [formData.payment_type, matchedFee?.id, matchedFee?.month_plans, matchedFee?.schofee_month_plans]);

  // Resolve SchoFee month-wise plans from API, admission response, or formula fallback
  const effectiveFinanceMonthPlans = useMemo<SchoFeeMonthPlan[]>(() => {
    const serverPlans =
      fetchedFeePlans.length > 0
        ? fetchedFeePlans
        : financeMonthPlans.length > 0
          ? financeMonthPlans
          : [];
    if (serverPlans.length > 0) {
      return [...serverPlans]
        .filter((p) => p && Number(p.months) > 0 && p.is_active !== false)
        .sort((a, b) => Number(a.months) - Number(b.months));
    }

    if (!matchedFee || !Array.isArray(matchedFee.installment_months)) return [];
    const monthsList = Array.from(
      new Set(
        matchedFee.installment_months
          .map((m) => Math.trunc(Number(m)))
          .filter((m) => Number.isFinite(m) && m > 0)
      )
    ).sort((a, b) => a - b);
    if (monthsList.length === 0) return [];

    const instituteBase = getInstituteFee(matchedFee, formData.course, formData.group_module);
    const regFee = getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates);
    const examMultiplier =
      formData.course !== "cseet" && (formData.group_module === "both" || formData.group_module === "all")
        ? detectedModuleCount
        : 1;
    const examFee = getIcsiExamFees(matchedFee, feeCandidates) * examMultiplier;
    const icsiFees = regFee + examFee;
    const schofeeBase = instituteBase + icsiFees;
    const chargePct = Number(matchedFee.installment_charge_percent ?? 1);
    const processingPct = Number(matchedFee.schofee_processing_fee_percent ?? 1);
    const processingFee = Math.round(schofeeBase * (processingPct / 100));

    return monthsList.map((n) => {
      const perInstBeforeProcessing = Math.round(schofeeBase / n + schofeeBase * (chargePct / 100));
      const schofeeTotal = perInstBeforeProcessing * n + processingFee;
      const schofeePerInst = Math.round(schofeeTotal / n);
      return {
        months: n,
        name: `${matchedFee.name || formData.course.toUpperCase()}_${n}M`,
        institute_base_amount: instituteBase,
        icsi_fees_amount: icsiFees,
        schofee_base_amount: schofeeBase,
        schofee_processing_fee_percent: processingPct,
        schofee_processing_fee_amount: processingFee,
        schofee_total_amount: schofeeTotal,
        schofee_per_installment_amount: schofeePerInst,
        is_active: true,
      };
    });
  }, [
    fetchedFeePlans,
    financeMonthPlans,
    matchedFee,
    formData.course,
    formData.group_module,
    formData.qualification,
    feeCandidates,
    detectedModuleCount,
  ]);

  // Keep selected finance tenure aligned with available SchoFee month plans
  useEffect(() => {
    if (formData.payment_type !== "finance" || effectiveFinanceMonthPlans.length === 0) return;
    const valid = effectiveFinanceMonthPlans.some((p) => Number(p.months) === Number(financeTenure));
    if (!valid) {
      setFinanceTenure(Number(effectiveFinanceMonthPlans[0].months));
    }
  }, [formData.payment_type, effectiveFinanceMonthPlans, financeTenure]);

  // Synchronize group_module with available options
  useEffect(() => {
    if (availableModuleOptions.length === 0) return;
    const validValues = availableModuleOptions.map((opt: ModuleOption) => opt.value);

    // If currently "all" and "both" is valid, normalize to "both"
    if (formData.group_module === "all" && validValues.includes("both")) {
      setFormData((prev) => ({ ...prev, group_module: "both" }));
      return;
    }

    // If current selection is not valid, reset to first option or "module_1"
    if (!validValues.includes(formData.group_module)) {
      const preferred = validValues.includes("module_1")
        ? "module_1"
        : validValues[0];
      setFormData((prev) => ({ ...prev, group_module: preferred }));
    }
  }, [availableModuleOptions, formData.group_module]);

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();

    if (currentStep === 1 && isSetupCompleted) {
      nextStep();
      return;
    }

    // Enforce compulsory & format validations for Step 1
    if (currentStep === 1) {
      const todayStr = new Date().toISOString().split("T")[0];
      let dobErr = validateRequired(formData.dob, "Date of Birth");
      if (!dobErr && formData.dob > todayStr) {
        dobErr = "Date of Birth cannot be in the future.";
      }

      // Ensure Student Phone, Father Phone, and Mother Phone are distinct
      const cleanStudent = (formData.phone_student || "").trim().replace(/\D/g, "");
      const cleanFather = (formData.phone_father || "").trim().replace(/\D/g, "");
      const cleanMother = (formData.phone_student_2 || "").trim().replace(/\D/g, "");

      let fatherPhoneErr = validatePhone(formData.phone_father, true, "Father's Phone");
      if (!fatherPhoneErr && cleanStudent && cleanFather && cleanStudent.slice(-10) === cleanFather.slice(-10)) {
        fatherPhoneErr = "Father's phone number cannot be the same as Student's phone number.";
      }

      let motherPhoneErr = validatePhone(formData.phone_student_2, false, "Mother's Phone");
      if (!motherPhoneErr && cleanStudent && cleanMother && cleanStudent.slice(-10) === cleanMother.slice(-10)) {
        motherPhoneErr = "Mother's phone number cannot be the same as Student's phone number.";
      } else if (!motherPhoneErr && cleanFather && cleanMother && cleanFather.slice(-10) === cleanMother.slice(-10)) {
        motherPhoneErr = "Father's phone number and Mother's phone number cannot be the same.";
      }

      const errors = cleanErrors({
        first_name: validateRequired(formData.first_name, "First Name"),
        surname: validateRequired(formData.surname, "Surname"),
        father_name: validateRequired(formData.father_name, "Father's Name"),
        mother_name: validateRequired(formData.mother_name, "Mother's Name"),
        dob: dobErr,
        category: validateRequired(formData.category, "Category"),
        phone_student: validatePhone(formData.phone_student, true, "Student Phone"),
        phone_father: fatherPhoneErr,
        phone_student_2: motherPhoneErr,
        email: validateEmail(formData.email, true, "Student Email"),
        email_parent: validateEmail(formData.email_parent, true, "Parent Email"),
        street: validateRequired(formData.street, "Street Address"),
        city: validateRequired(formData.city, "City"),
        state: validateRequired(formData.state, "State"),
        pincode: validatePincode(formData.pincode, true),
        country: validateRequired(formData.country, "Country"),
        qualification: validateRequired(formData.qualification, "Current Qualification"),
        course: validateRequired(formData.course, "Level"),
        tenth_board: validateRequired(formData.tenth_board, "10th Board"),
        tenth_medium: validateRequired(formData.tenth_medium, "10th Medium"),
        tenth_school: validateRequired(formData.tenth_school, "10th School Name"),
        tenth_coaching: validateRequired(formData.tenth_coaching, "10th Coaching Institute"),
        tenth_percentage: validatePercentage(formData.tenth_percentage, true, "10th Percentage"),
        tenth_percentile: validatePercentage(formData.tenth_percentile, true, "10th Percentile"),
        twelfth_board: validateRequired(formData.twelfth_board, "12th Board"),
        twelfth_medium: validateRequired(formData.twelfth_medium, "12th Medium"),
        twelfth_school: validateRequired(formData.twelfth_school, "12th School Name"),
        twelfth_coaching: validateRequired(formData.twelfth_coaching, "12th Coaching Institute"),
        twelfth_percentage: validatePercentage(formData.twelfth_percentage, false, "12th Percentage"),
        twelfth_percentile: validatePercentage(formData.twelfth_percentile, false, "12th Percentile"),
        inquiry_date: validateRequired(formData.inquiry_date, "Inquiry Date"),
        branch: validateRequired(formData.branch, "Branch"),
        incentive_source: validateRequired(formData.incentive_source, "How did you hear about us?"),
        school:
          incentiveMeta.requiresSchool &&
          !formData.school &&
          !formData.school_name_manual.trim()
            ? "Please select a partner school or enter a school name."
            : undefined,
      });

      if (hasErrors(errors)) {
        setFieldErrors(errors);
        toast.error(firstError(errors) || "Please fix the highlighted fields.");
        return;
      }
      setFieldErrors({});
    }

    if (currentStep === 2 && isStep2Completed && !isPaymentRetryRequired && !paymentModeChanged) {
      nextStep();
      return;
    }
    if (currentStep === 2) {
      const needsMode = formData.payment_type === "token" || formData.payment_type === "full_payment";
      let modeErr = needsMode ? validateRequired(formData.payment_mode, "Payment Mode") : undefined;
      if (
        isPaymentBounced &&
        formData.payment_mode !== "cash" &&
        formData.payment_mode !== "online"
      ) {
        modeErr = "Your previous payment bounced. Please select Cash or Online Payment to make a new payment.";
      } else if (
        isCashRejected &&
        !["cash", "cheque", "online"].includes(formData.payment_mode)
      ) {
        modeErr = "Your previous cash payment was rejected. Please select Cash, Cheque, or Online Payment to make a new payment.";
      }

      const step2Errors = cleanErrors({
        qualification: validateRequired(formData.qualification, "Current Qualification"),
        course: validateRequired(formData.course, "Course"),
        attempt_year: validateRequired(formData.attempt_year, "Attempt Year"),
        payment_type: validateRequired(formData.payment_type, "Payment Type"),
        payment_mode: modeErr,
        icsi_fees_payment: validateRequired(formData.icsi_fees_payment, "ICSI Fees Payment"),
      });
      if (hasErrors(step2Errors)) {
        setFieldErrors(step2Errors);
        toast.error(firstError(step2Errors) || "Please fix the highlighted fields.");
        return;
      }
      setFieldErrors({});
    }

    if (currentStep === 3 && paymentAmount) {
      const amtErr = validatePositiveNumber(paymentAmount, false, "Payment amount");
      if (amtErr) {
        setFieldErrors((prev) => ({ ...prev, paymentAmount: amtErr }));
        toast.error(amtErr);
        return;
      }
    }

    if (currentStep === 4) {
      const step4Errors = cleanErrors({
        doc_category_cert:
          formData.category === "sc_st" &&
          !docCategoryCertificate &&
          !existingDocs.doc_category_cert
            ? "Category Certificate is compulsory for SC/ST category."
            : undefined,
        consent: !formData.consent ? "Please accept the consent to proceed." : undefined,
      });
      if (hasErrors(step4Errors)) {
        setFieldErrors(step4Errors);
        toast.error(firstError(step4Errors) || "Please fix the highlighted fields.");
        return;
      }
      setFieldErrors({});
    }

    submitData(currentStep);
  };

  const buildStep2SetupPayload = (modeOverride?: string) => {
    const fd = new FormData();
    const effectiveMode = modeOverride ?? formData.payment_mode;
    STEP_2_FIELDS.forEach((key) => {
      const value = key === "payment_mode" ? effectiveMode : (formData as any)[key];
      if (key === "fee_structure") {
        const id = value || (matchedFee?.id ? String(matchedFee.id) : "");
        if (id) fd.append(key, String(id));
        return;
      }
      if (key === "combo_offer") {
        fd.append("combo_offer", String(Boolean(formData.combo_offer)));
        return;
      }
      if (key === "payment_mode") {
        if (formData.payment_type !== "finance" && value) {
          fd.append("payment_choice", String(value));
        }
        return;
      }
      if (value !== undefined && value !== null && value !== "") {
        fd.append(key, String(value));
      }
    });
    if (!fd.has("fee_structure") && matchedFee?.id) {
      fd.append("fee_structure", String(matchedFee.id));
    }
    return fd;
  };

  const handleUpdatePaymentModeOrLink = async (modeOverride?: string) => {
    const currentAdmissionId = savedAdmissionId || admissionId;
    const targetMode = (modeOverride ?? formData.payment_mode ?? "").trim().toLowerCase();
    if (!currentAdmissionId) {
      toast.error("Admission ID missing. Please complete Step 1 first.");
      return;
    }
    if (!targetMode || (isPaymentBounced && targetMode === "cheque")) {
      toast.error(
        isPaymentBounced
          ? "Previous payment bounced. Please select Cash or Online Payment."
          : "Please select a payment mode first."
      );
      return;
    }
    try {
      setGeneratingPaymentLink(true);
      const setupPayload = buildStep2SetupPayload(targetMode);
      const setupResponse = await axiosRequest({
        baseURL: import.meta.env.VITE_APP_BASE_URL,
        method: "POST",
        url: API.ADMISSIONS.SETUP(currentAdmissionId),
        data: setupPayload,
      });
      const setupData = setupResponse?.data?.data || setupResponse?.data || setupResponse;
      setFormData((prev) => ({ ...prev, payment_mode: targetMode }));
      setAdmissionPaymentChoice(targetMode);
      if (setupData?.status) setAdmissionStatus(setupData.status);
      if (setupData?.status_display) setAdmissionStatusDisplay(setupData.status_display);
      if (setupData?.payment_status) {
        setAdmissionPaymentStatus(String(setupData.payment_status).toLowerCase());
      } else if (isPaymentRetryRequired) {
        setAdmissionPaymentStatus("pending");
      }
      const newLink = setupData?.razorpay_payment_link || setupData?.payment_link || null;
      if (targetMode === "online") {
        if (newLink) setRazorpayPaymentLink(newLink);
        toast.success(
          newLink
            ? "New online payment link generated successfully!"
            : "Payment mode updated to Online. Check your Email/WhatsApp for the payment link."
        );
      } else {
        setRazorpayPaymentLink(null);
        toast.success(`Payment mode updated to ${targetMode === "cash" ? "Cash" : "Cheque"}!`);
      }
      if (Array.isArray(setupData?.payment_history)) setPaymentHistory(setupData.payment_history);
      if (setupData?.total_fees != null) setTotalFeesAmount(setupData.total_fees);
      if (setupData?.remaining_fees != null) setRemainingFeesAmount(setupData.remaining_fees);
      if (isPaymentRetryRequired) {
        setPaymentScreenshot(null);
        setExistingPaymentScreenshot(null);
        setTransactionId("");
        setPaymentNote("");
        setPaymentProofSuccess(false);
      }
      setFieldErrors((prev) => ({ ...prev, payment_mode: undefined }));
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        err?.message ||
        "Failed to update payment mode.";
      toast.error(msg);
    } finally {
      setGeneratingPaymentLink(false);
    }
  };

  /* ── Submit Steps 1-3 ── */
  const submitData = (stepToSubmit: number) => {
    if (stepToSubmit === 2 && isStep2Completed && !isPaymentRetryRequired && !paymentModeChanged) {
      nextStep();
      return;
    }
    const isFinalStep = stepToSubmit === 4;
    if (isFinalStep && !formData.consent) {
      toast.error("Please accept the consent to proceed.");
      return;
    }

    const payload = new FormData();

    if (stepToSubmit === 1) {
      // ONLY append Step 1 fields (Personal, Address, Academics, Reference)
      STEP_1_FIELDS.forEach((key) => {
        const value = (formData as any)[key];
        if (value === undefined || value === null) return;
        if (
          key === "tenth_percentage" ||
          key === "tenth_percentile" ||
          key === "twelfth_percentage" ||
          key === "twelfth_percentile"
        ) {
          if (value) payload.append(key, String(parseFloat(value as string)));
        } else if (key === "reference_name") {
          if (value) payload.append(key, String(value));
        } else if (
          [
            "incentive_source",
            "school",
            "school_name_manual",
            "tele_caller",
            "counsellor",
            "sales_person",
            "front_desk",
          ].includes(key)
        ) {
          if (String(value).trim()) payload.append(key, String(value).trim());
        } else {
          payload.append(key, String(value));
        }
      });
    } else if (stepToSubmit === 2) {
      // ONLY append Step 2 fields (Course, Module, Fees, Payment Plan)
      STEP_2_FIELDS.forEach((key) => {
        const value = (formData as any)[key];
        if (key === "fee_structure") {
          const id = value || (matchedFee?.id ? String(matchedFee.id) : "");
          if (id) payload.append(key, String(id));
          return;
        }
        if (key === "combo_offer") {
          payload.append("combo_offer", String(Boolean(formData.combo_offer)));
          return;
        }
        if (key === "payment_mode") {
          // Do not send payment_choice for finance — backend choices are only ('cash', 'cheque', 'online')
          if (formData.payment_type !== "finance" && value) {
            payload.append("payment_choice", String(value));
          }
          return;
        }
        if (value !== undefined && value !== null && value !== "") {
          payload.append(key, String(value));
        }
      });
      if (!payload.has("fee_structure") && matchedFee?.id) {
        payload.append("fee_structure", String(matchedFee.id));
      }
    } else if (stepToSubmit === 3) {
      // ONLY append Step 3 payment proof fields
      if (transactionId.trim()) payload.append("transaction_id", transactionId.trim());
      if (paymentAmount) payload.append("payment_amount", String(paymentAmount));
      if (paymentNote.trim()) payload.append("payment_note", paymentNote.trim());
      const submittedTime = istDateTimeLocalToISO(paymentSubmittedAt);
      payload.append("payment_submitted_at", submittedTime);
      if (paymentScreenshot) payload.append("payment_screenshot", paymentScreenshot);
    } else if (stepToSubmit === 4) {
      // ONLY append Step 4 fields & documents
      payload.append("consent", String(formData.consent));
      if (docSignature) payload.append("doc_signature", docSignature);
      if (docPhoto) payload.append("doc_photo", docPhoto);
      if (docIdCard) payload.append("doc_id_card", docIdCard);
      if (docPanCard) payload.append("doc_pan_card", docPanCard);
      if (docDobCertificate) payload.append("doc_dob_certificate", docDobCertificate);
      if (doc12thReceipt) payload.append("doc_twelfth_receipt", doc12thReceipt);
      if (doc12thMarkSheet) payload.append("doc_twelfth_marksheet", doc12thMarkSheet);
      if (docCategoryCertificate) payload.append("doc_category_cert", docCategoryCertificate);
    }

    setLoading(true);

    const isFreshStep1 = stepToSubmit === 1 && !isIncompleteAdmission && !savedAdmissionId;
    const currentAdmissionId = savedAdmissionId || admissionId;

    if (stepToSubmit > 1 && !currentAdmissionId) {
      toast.error("Admission ID is missing. Please complete Step 1 first.");
      setLoading(false);
      return;
    }

    if (stepToSubmit === 3) {
      const hasAnyPaymentDetail = Boolean(
        paymentAmount || transactionId.trim() || paymentScreenshot || existingPaymentScreenshot || paymentNote.trim()
      );

      if (!hasAnyPaymentDetail) {
        toast.error("Please enter a payment amount, transaction ID, or upload a receipt screenshot.");
        setLoading(false);
        return;
      }
      setPaymentProofSubmitting(true);
    }
    if (stepToSubmit === 2) {
      // Step 2 calls 2 APIs:
      // 1. PATCH /api/v1/admissions/<id>/ (saves Step 2 course info & fee structure)
      // 2. POST /api/v1/admissions/<id>/setup/ (triggers backend setup endpoint & calculations)
      //
      // NOTE: We use axiosRequest directly for the 2nd call (POST /setup/) because
      // the saga uses takeLatest(SUBMIT_ADMISSION), so dispatching a second action
      // with the same type inside the first's callback would cause takeLatest to
      // cancel the running saga. Using axiosRequest bypasses Redux entirely for
      // the setup call, ensuring both APIs actually fire.
      dispatch({
        type: admissionActions.SUBMIT_ADMISSION,
        method: "PATCH",
        endPoint: API.ADMISSIONS.SUBMIT(currentAdmissionId),
        body: payload,
        auth: false,
        isFormData: true,
        setLoading: (val: boolean) => setLoading(val),
        getResponse: async (patchRes: any) => {
          const resData = patchRes?.data?.data || patchRes?.data || patchRes;
          if (resData?.status) setAdmissionStatus(resData.status);
          if (resData?.status_display) setAdmissionStatusDisplay(resData.status_display);

          // Step 1/2 Finance path: bypass /setup/ (which creates token/full Razorpay links) and open the dedicated SchoFee page
          if (formData.payment_type === "finance") {
            setRazorpayPaymentLink(null);
            setIsSetupCompleted(true);
            setAutofilledFields((prev) => {
              const next = { ...prev };
              [...STEP_1_FIELDS, ...STEP_2_FIELDS].forEach((key) => {
                const val = (formData as any)[key];
                if (val !== undefined && val !== null && String(val).trim() !== "") {
                  next[key] = true;
                }
              });
              return next;
            });
            setLoading(false);
            toast.success("Course & loan plan saved! Redirecting to SchoFee Education Loan...");
            openSchoFeeLoanPage(String(currentAdmissionId));
            return;
          }

          // 2nd API call: POST to /setup/ using axiosRequest directly
          const wasRetryPayment = isPaymentRetryRequired;
          try {
            setLoading(true);
            const setupResponse = await axiosRequest({
              baseURL: import.meta.env.VITE_APP_BASE_URL,
              method: "POST",
              url: API.ADMISSIONS.SETUP(currentAdmissionId),
              data: payload,
            });
            const setupData = setupResponse?.data?.data || setupResponse?.data || setupResponse;
            if (setupData?.status) setAdmissionStatus(setupData.status);
            if (setupData?.status_display) setAdmissionStatusDisplay(setupData.status_display);
            if (setupData?.payment_status) {
              setAdmissionPaymentStatus(String(setupData.payment_status).toLowerCase());
            } else if (wasRetryPayment) {
              setAdmissionPaymentStatus("pending");
            }
            if (formData.payment_mode) {
              setAdmissionPaymentChoice(String(formData.payment_mode).toLowerCase());
            }
            if (setupData?.razorpay_payment_link) {
              setRazorpayPaymentLink(setupData.razorpay_payment_link);
            } else if (wasRetryPayment && formData.payment_mode === "cash") {
              setRazorpayPaymentLink(null);
            }
            if (Array.isArray(setupData?.payment_history)) setPaymentHistory(setupData.payment_history);
            if (setupData?.total_fees != null) setTotalFeesAmount(setupData.total_fees);
            if (setupData?.remaining_fees != null) setRemainingFeesAmount(setupData.remaining_fees);
            const setupTerms =
              setupData?.token_payment_terms_note ||
              setupData?.terms_note ||
              setupData?.fee_terms_note ||
              resData?.token_payment_terms_note ||
              resData?.terms_note ||
              resData?.fee_terms_note;
            if (setupTerms) setTokenTermsNote(setupTerms);

            if (wasRetryPayment) {
              setPaymentScreenshot(null);
              setExistingPaymentScreenshot(null);
              setTransactionId("");
              setPaymentNote("");
              setPaymentProofSuccess(false);
            }

            // Pre-populate expected payment amount if empty
            const instFee = getInstituteFee(matchedFee, formData.course, formData.group_module);
            const tokenAmt = Number(matchedFee?.token_amount || 0);
            if (formData.payment_type === "token" && tokenAmt > 0) {
              setPaymentAmount((prev) => prev || String(tokenAmt));
            } else if (formData.payment_type === "full_payment" && instFee > 0) {
              setPaymentAmount((prev) => prev || String(instFee));
            }
            if (!paymentSubmittedAt) {
              setPaymentSubmittedAt(toISTDateTimeLocal());
            }

            // Mark setup as completed and lock pre-filled details so user cannot edit them
            setIsSetupCompleted(true);
            setAutofilledFields((prev) => {
              const next = { ...prev };
              [...STEP_1_FIELDS, ...STEP_2_FIELDS].forEach((key) => {
                const val = (formData as any)[key];
                if (val !== undefined && val !== null && String(val).trim() !== "") {
                  next[key] = true;
                }
              });
              return next;
            });

            toast.success("Course details & payment plan saved successfully!");
            setLoading(false);
            nextStep();
          } catch (setupErr: any) {
            setLoading(false);
            let msg =
              setupErr?.response?.data?.message ||
              setupErr?.response?.data?.error ||
              setupErr?.response?.data?.detail;
            if (!msg && setupErr?.response?.data && typeof setupErr.response.data === "object") {
              const firstKey = Object.keys(setupErr.response.data)[0];
              const val = setupErr.response.data[firstKey];
              msg = Array.isArray(val) ? `${firstKey}: ${val[0]}` : String(val);
            }
            if (!msg) msg = setupErr?.message || "Failed to setup course. Please try again.";
            toast.error(msg);
          }
        },
        getError: (err: any) => {
          setLoading(false);
          let msg =
            err?.response?.data?.message ||
            err?.response?.data?.error ||
            err?.response?.data?.detail;
          if (!msg && err?.response?.data && typeof err.response.data === "object") {
            const firstKey = Object.keys(err.response.data)[0];
            const val = err.response.data[firstKey];
            msg = Array.isArray(val) ? `${firstKey}: ${val[0]}` : String(val);
          }
          if (!msg) msg = err?.message || "Failed to save course data. Please try again.";
          toast.error(msg);
        },
      });
      return;
    }

    const method = "PATCH";
    const endpoint = currentAdmissionId
      ? API.ADMISSIONS.SUBMIT(currentAdmissionId)
      : API.ADMISSIONS.CREATE;

    dispatch({
      type: admissionActions.SUBMIT_ADMISSION,
      method: method,
      endPoint: endpoint,
      body: payload,
      auth: false,
      isFormData: true,
      setLoading: (val: boolean) => {
        setLoading(val);
        if (stepToSubmit === 3) {
          setPaymentProofSubmitting(val);
        }
      },
      getResponse: (res: any) => {
        // Support both data.admission_id and data.id from response
        const resData = res?.data?.data || res?.data || res;
        const newId =
          resData?.admission_id ||
          resData?.id ||
          res?.admission_id ||
          res?.id ||
          res?.data?.admission_id ||
          res?.data?.id;
        const validId = String(newId || savedAdmissionId || "");
        if (validId) {
          setSavedAdmissionId(validId);
          setSearchParams({ id: validId });
        }
        if (resData?.status) setAdmissionStatus(resData.status);
        if (resData?.status_display) setAdmissionStatusDisplay(resData.status_display);

        if (stepToSubmit === 3) {
          setPaymentProofSubmitting(false);
          setPaymentProofSuccess(true);
          if (resData?.payment_screenshot) {
            setExistingPaymentScreenshot(resData.payment_screenshot);
          }
          if (Array.isArray(resData?.payment_history)) {
            setPaymentHistory(resData.payment_history);
          }
          toast.success("Payment proof details submitted successfully!");
          nextStep();
          return;
        } else if (isFinalStep) {
          if (resData?.doc_signature) setExistingDocs((prev) => ({ ...prev, doc_signature: resData.doc_signature }));
          if (resData?.doc_photo) setExistingDocs((prev) => ({ ...prev, doc_photo: resData.doc_photo }));
          if (resData?.doc_id_card) setExistingDocs((prev) => ({ ...prev, doc_id_card: resData.doc_id_card }));
          if (resData?.doc_pan_card) setExistingDocs((prev) => ({ ...prev, doc_pan_card: resData.doc_pan_card }));
          if (resData?.doc_dob_certificate) setExistingDocs((prev) => ({ ...prev, doc_dob_certificate: resData.doc_dob_certificate }));
          if (resData?.doc_twelfth_receipt) setExistingDocs((prev) => ({ ...prev, doc_twelfth_receipt: resData.doc_twelfth_receipt }));
          if (resData?.doc_twelfth_marksheet) setExistingDocs((prev) => ({ ...prev, doc_twelfth_marksheet: resData.doc_twelfth_marksheet }));
          if (resData?.doc_category_cert) setExistingDocs((prev) => ({ ...prev, doc_category_cert: resData.doc_category_cert }));
          if (Array.isArray(resData?.payment_history)) setPaymentHistory(resData.payment_history);
          if (resData?.razorpay_payment_link) setRazorpayPaymentLink(resData.razorpay_payment_link);
          const stepTerms = resData?.token_payment_terms_note || resData?.terms_note || resData?.fee_terms_note;
          if (stepTerms) setTokenTermsNote(stepTerms);

          setIsSubmitted(true);
          setShowSuccessScreen(true);
          toast.success("Admission application submitted successfully!");

          // Pre-populate expected payment amount if empty
          const instFee = getInstituteFee(matchedFee, formData.course, formData.group_module);
          const tokenAmt = Number(matchedFee?.token_amount || 0);
          if (formData.payment_type === "token" && tokenAmt > 0) {
            setPaymentAmount((prev) => prev || String(tokenAmt));
          } else if (formData.payment_type === "full_payment" && instFee > 0) {
            setPaymentAmount((prev) => prev || String(instFee));
          }
          if (!paymentSubmittedAt) {
            setPaymentSubmittedAt(toISTDateTimeLocal());
          }

          setCurrentStep(4);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          nextStep();
        }
      },
      getError: (err: any) => {
        if (stepToSubmit === 3) {
          setPaymentProofSubmitting(false);
        }
        const status = err?.response?.status;
        const isTimeout =
          err?.code === "ECONNABORTED" ||
          status === 499 ||
          status === 504 ||
          (typeof err?.message === "string" && err.message.toLowerCase().includes("timeout"));
        let msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.response?.data?.detail;
        if (!msg && isTimeout) {
          msg = "Request timed out while saving your submission. Please try again.";
        }
        if (!msg && err?.response?.data && typeof err.response.data === "object") {
          const firstKey = Object.keys(err.response.data)[0];
          const val = err.response.data[firstKey];
          msg = Array.isArray(val) ? `${firstKey}: ${val[0]}` : String(val);
        }
        if (!msg) msg = err?.message || "Failed to save data. Please try again.";
        toast.error(msg);
      },
    });
  };

  /* ── Submit Payment Proof (Step 4 PATCH Request) ── */
  const handlePatchPaymentProof = (e?: React.FormEvent) => { if (e) e.preventDefault(); submitData(3); }; const _unusedPatch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetId = savedAdmissionId || admissionId;
    if (!targetId) {
      toast.error("Admission ID is missing. Please save Step 1-3 first.");
      return;
    }

    if (!paymentAmount && !transactionId.trim() && !paymentScreenshot && !existingPaymentScreenshot) {
      toast.error("Please enter a payment amount, transaction ID, or upload a receipt screenshot.");
      return;
    }

    const payload = new FormData();
    if (transactionId.trim()) {
      payload.append("transaction_id", transactionId.trim());
    }
    if (paymentAmount) {
      payload.append("payment_amount", String(paymentAmount));
    }
    if (paymentNote.trim()) {
      payload.append("payment_note", paymentNote.trim());
    }

    const submittedTime = istDateTimeLocalToISO(paymentSubmittedAt);
    payload.append("payment_submitted_at", submittedTime);

    if (paymentScreenshot) {
      payload.append("payment_screenshot", paymentScreenshot);
    }

    setPaymentProofSubmitting(true);

    dispatch({
      type: admissionActions.SUBMIT_ADMISSION,
      method: "PATCH",
      endPoint: API.ADMISSIONS.SUBMIT(targetId),
      body: payload,
      auth: false,
      isFormData: true,
      setLoading: (val: boolean) => setPaymentProofSubmitting(val),
      getResponse: (res: any) => {
        const data = res?.data?.data || res?.data || res;
        setPaymentProofSuccess(true);
        if (data?.payment_screenshot) {
          setExistingPaymentScreenshot(data.payment_screenshot);
        }
        if (Array.isArray(data?.payment_history)) {
          setPaymentHistory(data.payment_history);
        }
        toast.success("Payment proof and transaction details submitted successfully!");
      },
      getError: (err: any) => {
        let msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.response?.data?.detail;
        if (!msg && err?.response?.data && typeof err.response.data === "object") {
          const firstKey = Object.keys(err.response.data)[0];
          const val = err.response.data[firstKey];
          msg = Array.isArray(val) ? `${firstKey}: ${val[0]}` : String(val);
        }
        if (!msg) msg = err?.message || "Failed to submit payment details. Please try again.";
        toast.error(msg);
      },
    });
  };

  /* ────────────────────────────────────────────────────────────
     FORM
     ──────────────────────────────────────────────────────────── */
  return (
    <div
      className="min-h-screen py-8 sm:py-12 px-3 sm:px-6 lg:px-8"
      style={{
        background: `linear-gradient(180deg, ${T.surface} 0%, ${T.primaryLight}30 100%)`,
        fontFamily: T.bodyFont,
      }}
    >
      <div className="max-w-4xl mx-auto">
        {/* ── Header ── */}
        <div className="text-center mb-6 sm:mb-8">
          <img
            src={logo}
            alt="Insight ERP"
            className="h-16 sm:h-20 object-contain mx-auto mb-4 sm:mb-5"
          />
          <h1
            className="text-2xl sm:text-3xl font-bold tracking-tight"
            style={{ color: T.navy, fontFamily: T.headingFont }}
          >
            Student Admission Form
          </h1>
          <p className="mt-2 text-sm sm:text-base max-w-md mx-auto" style={{ color: T.textMuted }}>
            Complete the registration form below to confirm your admission
          </p>

          {/* ── Admission Status / Switch Banner ── */}
          {!showSuccessScreen && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {savedAdmissionId || admissionId ? (
                <>
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Admission ID: <strong>#{savedAdmissionId || admissionId}</strong></span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setInputAdmissionId(savedAdmissionId || admissionId || "");
                      setEntryMode("resume");
                      setIsChoiceModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 shadow-sm hover:shadow cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5 text-amber-600" />
                    <span>Change Admission ID</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartNewAdmission}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 shadow-sm hover:shadow cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-gray-500" />
                    <span>Start New Admission Form</span>
                  </button>
                </>
              ) : (
                <>
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-amber-500/10 text-amber-900 border border-amber-300/80">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span>New Admission Form</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setInputAdmissionId("");
                      setEntryMode("resume");
                      setIsChoiceModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 shadow-sm hover:shadow cursor-pointer"
                  >
                    <FileEdit className="w-4 h-4 text-amber-600" />
                    <span>Incomplete admission form? <strong>Enter Admission ID</strong></span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Choice & Resume Admission Modal ── */}
        <Dialog open={isChoiceModalOpen} onOpenChange={setIsChoiceModalOpen}>
          <DialogContent className="sm:max-w-lg p-0 overflow-hidden bg-white border border-gray-100 rounded-3xl shadow-2xl">
            {/* Header */}
            <div
              className="px-6 pt-6 pb-5 text-white"
              style={{
                background: `linear-gradient(135deg, ${T.navy} 0%, #001733 100%)`,
                borderBottom: `3px solid ${T.primary}`,
              }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shadow-inner"
                  style={{ background: "rgba(247,169,0,0.2)" }}
                >
                  <GraduationCap className="w-5 h-5" style={{ color: T.primary }} />
                </div>
                <div>
                  <span className="text-[11px] font-bold tracking-wider uppercase text-amber-400">
                    INSIGHT CS Classes
                  </span>
                  <DialogTitle className="text-lg sm:text-xl font-bold leading-tight text-white" style={{ fontFamily: T.headingFont }}>
                    Student Admission Form
                  </DialogTitle>
                </div>
              </div>
              <DialogDescription className="text-xs sm:text-sm text-gray-300">
                {entryMode === "select"
                  ? "Please select how you would like to proceed with your admission:"
                  : "Enter your Admission ID below to retrieve your saved details and continue."}
              </DialogDescription>
            </div>

            <div className="p-6">
              {entryMode === "select" ? (
                <div className="space-y-3.5">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Select Admission Option
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Option 1: New Admission Form */}
                    <div
                      onClick={() => {
                        handleStartNewAdmission();
                      }}
                      className="group relative flex flex-col justify-between p-4 sm:p-5 rounded-2xl border-2 border-gray-200 hover:border-amber-400 bg-white hover:bg-amber-50/40 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md"
                    >
                      <div>
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-100 text-amber-800 mb-3 group-hover:scale-105 transition-transform">
                          <Sparkles className="w-5 h-5 text-amber-600" />
                        </div>
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-full mb-1.5">
                          Fresh Form
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-gray-900 group-hover:text-amber-700 transition-colors">
                          New Admission Form
                        </h3>
                        <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                          Start a fresh admission application from Step 1.
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-xs font-bold text-amber-800 group-hover:underline">
                        <span>Start New Admission</span>
                        <span className="ml-1 transition-transform group-hover:translate-x-1">→</span>
                      </div>
                    </div>

                    {/* Option 2: Incomplete Admission Form */}
                    <div
                      onClick={() => {
                        setInputAdmissionId(savedAdmissionId || admissionId || "");
                        setEntryMode("resume");
                      }}
                      className="group relative flex flex-col justify-between p-4 sm:p-5 rounded-2xl border-2 border-gray-200 hover:border-blue-400 bg-white hover:bg-blue-50/40 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md"
                    >
                      <div>
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-blue-100 text-blue-800 mb-3 group-hover:scale-105 transition-transform">
                          <ClipboardList className="w-5 h-5 text-blue-600" />
                        </div>
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-blue-800 bg-blue-100/80 px-2 py-0.5 rounded-full mb-1.5">
                          Details Saved
                        </span>
                        <h3 className="text-sm sm:text-base font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                          Incomplete Admission Form
                        </h3>
                        <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                          Already started? Enter your <strong>Admission ID</strong> to continue.
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-xs font-bold text-blue-700 group-hover:underline">
                        <span>Enter Admission ID</span>
                        <span className="ml-1 transition-transform group-hover:translate-x-1">→</span>
                      </div>
                    </div>
                  </div>

                </div>
              ) : entryMode === "resume" ? (
                /* Resume Incomplete Admission Form View */
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    loadAdmissionById(inputAdmissionId);
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="resume_admission_id" className="text-xs sm:text-sm font-semibold" style={{ color: T.text }}>
                      Admission ID <span style={{ color: T.error }}>*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="resume_admission_id"
                        type="text"
                        required
                        maxLength={50}
                        placeholder="e.g. 1042"
                        value={inputAdmissionId}
                        onChange={(e) => {
                          setInputAdmissionId(e.target.value);
                          if (resumeError) setResumeError(undefined);
                        }}
                        disabled={loadingExisting}
                        className={errorInputClass(Boolean(resumeError), "h-11 pl-9 text-sm font-semibold uppercase")}
                        autoFocus
                      />
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3.5 pointer-events-none" />
                    </div>
                    <FieldError message={resumeError} />
                  </div>

                  <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between items-center gap-2 pt-3">
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={loadingExisting}
                      onClick={() => setEntryMode("select")}
                      className="w-full sm:w-auto h-10 px-3 text-xs font-semibold text-gray-600 hover:text-gray-900"
                    >
                      <ArrowLeft className="w-4 h-4 mr-1.5" />
                      Back to Options
                    </Button>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={loadingExisting}
                        onClick={() => setIsChoiceModalOpen(false)}
                        className="h-10 px-4 text-xs font-semibold"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={loadingExisting}
                        className="h-10 px-5 text-xs font-semibold text-black"
                        style={{ background: T.primary }}
                      >
                        {loadingExisting ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Loading Admission...
                          </>
                        ) : (
                          "Load Admission"
                        )}
                      </Button>
                    </div>
                  </DialogFooter>
                </form>
              ) : (
                /* Auto-Fetch from Inquiry / Phone Form View */
                <form
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAutoFetch(autoFetchQuery);
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="autofetch_query_input" className="text-xs sm:text-sm font-semibold" style={{ color: T.text }}>
                      10-digit Phone Number or Inquiry ID <span style={{ color: T.error }}>*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="autofetch_query_input"
                        type="text"
                        required
                        maxLength={50}
                        placeholder="e.g. 9954563258 or Inquiry ID"
                        value={autoFetchQuery}
                        onChange={(e) => {
                          setAutoFetchQuery(e.target.value);
                          if (autoFetchError) setAutoFetchError(undefined);
                        }}
                        disabled={autoFetchLoading}
                        className={errorInputClass(Boolean(autoFetchError), "h-11 pl-9 text-sm font-semibold uppercase")}
                        autoFocus
                      />
                      <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3.5 pointer-events-none" />
                    </div>
                    <FieldError message={autoFetchError} />
                    <p className="text-[11px] text-gray-500">
                      We will search our database and automatically fill your personal, contact, address, and academic background details in capital.
                    </p>
                  </div>

                  <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-between items-center gap-2 pt-3">
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={autoFetchLoading}
                      onClick={() => setEntryMode("select")}
                      className="w-full sm:w-auto h-10 px-3 text-xs font-semibold text-gray-600 hover:text-gray-900"
                    >
                      <ArrowLeft className="w-4 h-4 mr-1.5" />
                      Back to Options
                    </Button>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={autoFetchLoading}
                        onClick={() => setIsChoiceModalOpen(false)}
                        className="h-10 px-4 text-xs font-semibold"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={autoFetchLoading}
                        className="h-10 px-5 text-xs font-semibold text-black"
                        style={{ background: T.primary }}
                      >
                        {autoFetchLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Fetching Details...
                          </>
                        ) : (
                          "Auto-Fetch Details"
                        )}
                      </Button>
                    </div>
                  </DialogFooter>
                </form>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* ── Stepper ── */}
        {!showSuccessScreen && (
          <div className="flex items-center justify-center mb-8">
            <div className="flex items-center space-x-2 sm:space-x-3 md:space-x-4">
              {[
                { num: 1, stepIdx: 1, label: "Personal Info" },
                { num: 2, stepIdx: 2, label: "Course Info" },
                { num: 3, stepIdx: 3, label: formData.payment_type === "finance" ? "SchoFee Loan" : "Payment Proof" },
                { num: 4, stepIdx: 4, label: "Documents" },
              ].map((step, idx, arr) => {
                const isClickable = Boolean(savedAdmissionId) || step.num <= currentStep;
                return (
                  <React.Fragment key={step.num}>
                    <div
                      className={`flex flex-col items-center ${isClickable ? "cursor-pointer" : "cursor-default"}`}
                      onClick={() => {
                        if (isClickable) {
                          if (step.num === 3 && formData.payment_type === "finance") {
                            const targetId = String(savedAdmissionId || admissionId || "");
                            if (targetId) {
                              openSchoFeeLoanPage(targetId);
                              return;
                            }
                          }
                          setCurrentStep(step.num);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }
                      }}
                    >
                      <div
                        className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-sm sm:text-base transition-colors duration-300 ${
                          currentStep >= step.num
                            ? 'bg-amber-500 text-white shadow-md'
                            : 'bg-gray-200 !text-white !important'
                        }`}
                        style={{
                          background: currentStep >= step.num ? T.primary : T.grayLight,
                          color: currentStep >= step.num ? T.black : T.textMuted,
                        }}
                      >
                        {step.stepIdx}
                      </div>
                      <span
                        className="text-xs sm:text-sm mt-1.5 font-medium hidden sm:block"
                        style={{ color: currentStep >= step.num ? T.black : T.textMuted }}
                      >
                        {step.label}
                      </span>
                    </div>
                    {idx < arr.length - 1 && (
                      <div
                        className={`w-6 sm:w-10 md:w-16 h-1 rounded-full transition-colors duration-300 mb-5 sm:mb-6 ${
                          currentStep > step.num ? 'bg-amber-500' : 'bg-gray-200'
                        }`}
                        style={{ background: currentStep > step.num ? T.primary : T.grayLight }}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {showSuccessScreen ? (
          <div className="space-y-6 sm:space-y-8 animate-in fade-in zoom-in-95 duration-300">
            {/* Print Styling */}
            <style>{`
              @media print {
                body { background: white !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                .no-print { display: none !important; }
                .print-only { display: block !important; }
                .print-shadow-none { box-shadow: none !important; border: 1px solid #ddd !important; }
              }
            `}</style>

            {/* ── Main Hero Confirmation Card ── */}
            <div
              className="rounded-3xl p-6 sm:p-10 text-center relative overflow-hidden print-shadow-none"
              style={{
                background: T.card,
                border: `1px solid ${T.border}`,
                boxShadow: "0 10px 40px rgba(0,33,71,0.08)",
              }}
            >
              <div
                className="absolute -top-24 -left-24 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-20"
                style={{ background: T.primary }}
              />
              <div
                className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full blur-3xl pointer-events-none opacity-20"
                style={{ background: T.success }}
              />

              {/* Success Badge Icon */}
              <div
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center mx-auto mb-5 sm:mb-6 shadow-md relative"
                style={{
                  background: `linear-gradient(135deg, ${T.success}20 0%, ${T.success}35 100%)`,
                  border: `3px solid ${T.success}40`,
                }}
              >
                <div
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center shadow-inner"
                  style={{ background: T.success }}
                >
                  <CheckCircle2 className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-3 bg-emerald-100 text-emerald-900 border border-emerald-300">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Admission Application Confirmed</span>
              </div>

              <h2
                className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-2 sm:mb-3"
                style={{ color: T.navy, fontFamily: T.headingFont }}
              >
                Admission Application Submitted Successfully!
              </h2>

              <p className="text-sm sm:text-base max-w-xl mx-auto mb-6 text-muted-foreground leading-relaxed">
                Congratulations, <strong className="text-foreground">{formData.first_name} {formData.surname}</strong>! Your admission application for{" "}
                <strong className="text-foreground uppercase">
                  {formData.course === "cseet"
                    ? "CSEET"
                    : formData.course === "cs_executive"
                    ? "CS Executive"
                    : formData.course === "cs_professional"
                    ? "CS Professional"
                    : (formData.course || "").replace(/_/g, " ")}
                </strong>{" "}
                has been submitted and recorded with INSIGHT CS Classes.
              </p>

              {/* Admission ID & Status Highlight Box */}
              <div className="max-w-2xl mx-auto p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-300 flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                <div>
                  <span className="text-xs font-bold tracking-wider uppercase text-amber-900 block">
                    Official Application / Admission ID
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-2xl sm:text-3xl font-mono font-black text-amber-950">
                      #{savedAdmissionId || "SUBMITTED"}
                    </span>
                    {savedAdmissionId && (
                      <button
                        type="button"
                        onClick={handleCopyId}
                        className="p-1.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-xs font-semibold transition-all inline-flex items-center gap-1 no-print cursor-pointer shadow-xs"
                        title="Copy Application ID"
                      >
                        {copiedId ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-[11px] text-emerald-700 font-bold">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-amber-800" />
                            <span className="text-[11px]">Copy ID</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:items-end gap-1.5 w-full sm:w-auto">
                  <Badge
                    className="text-xs font-bold px-3 py-1 bg-emerald-100 text-emerald-900 border-emerald-300 shadow-xs"
                  >
                    {admissionStatusDisplay || admissionStatus || "Submitted - Verification in Progress"}
                  </Badge>
                  <span className="text-[11px] text-amber-900/80">
                    Recorded Date: {new Date(istDateTimeLocalToISO(paymentSubmittedAt)).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
                  </span>
                </div>
              </div>
            </div>

            {/* ── Summary Grid Cards ── */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
              {/* Card 1: Student Profile Details */}
              <div
                className="rounded-2xl p-5 sm:p-6 space-y-3.5 print-shadow-none"
                style={{ background: T.card, border: `1px solid ${T.border}` }}
              >
                <div className="flex items-center gap-2 pb-3 border-b border-border/60">
                  <User className="w-5 h-5 text-amber-600 shrink-0" />
                  <h3 className="font-bold text-base text-foreground" style={{ fontFamily: T.headingFont }}>
                    Student Profile Details
                  </h3>
                </div>

                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Full Name</span>
                    <span className="font-bold text-right text-foreground uppercase">
                      {formData.first_name} {formData.father_name} {formData.surname}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Date of Birth</span>
                    <span className="font-semibold text-right text-foreground">
                      {formData.dob || "—"}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Category</span>
                    <span className="font-semibold text-right text-foreground uppercase">
                      {formData.category || "General"}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Student Mobile</span>
                    <span className="font-semibold text-right text-foreground">
                      {formData.phone_student || "—"}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Father / Mother Phone</span>
                    <span className="font-semibold text-right text-foreground">
                      {formData.phone_father || formData.phone_student_2 || "—"}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Email Address</span>
                    <span className="font-semibold text-right text-foreground lowercase break-all">
                      {formData.email || "—"}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2 pt-2 border-t border-border/40">
                    <span className="text-muted-foreground font-medium">Residential Address</span>
                    <span className="font-semibold text-right text-foreground uppercase max-w-[220px]">
                      {formData.street ? `${formData.street}, ` : ""}{formData.city || "—"}, {formData.state || "—"} {formData.pincode ? `- ${formData.pincode}` : ""}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: Course & Academic Selection */}
              <div
                className="rounded-2xl p-5 sm:p-6 space-y-3.5 print-shadow-none"
                style={{ background: T.card, border: `1px solid ${T.border}` }}
              >
                <div className="flex items-center gap-2 pb-3 border-b border-border/60">
                  <GraduationCap className="w-5 h-5 text-amber-600 shrink-0" />
                  <h3 className="font-bold text-base text-foreground" style={{ fontFamily: T.headingFont }}>
                    Course & Academic Details
                  </h3>
                </div>

                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Enrolled Course</span>
                    <span className="font-bold text-right text-foreground uppercase">
                      {formData.course === "cseet"
                        ? "CSEET"
                        : formData.course === "cs_executive"
                        ? "CS Executive"
                        : formData.course === "cs_professional"
                        ? "CS Professional"
                        : (formData.course || "").replace(/_/g, " ")}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Module / Group</span>
                    <span className="font-semibold text-right text-foreground uppercase">
                      {formData.group_module === "both"
                        ? "Both Modules"
                        : formData.group_module === "full"
                        ? "Full Course"
                        : (formData.group_module || "").replace(/_/g, " ")}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Target Batch Attempt</span>
                    <span className="font-semibold text-right text-foreground uppercase">
                      {formData.batch_attempt} {formData.attempt_year}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Current Qualification</span>
                    <span className="font-semibold text-right text-foreground uppercase">
                      {(formData.qualification || "").replace(/_/g, " ")}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">10th Details</span>
                    <span className="font-semibold text-right text-foreground uppercase">
                      {formData.tenth_board?.toUpperCase()} ({formData.tenth_medium?.toUpperCase()}) {formData.tenth_percentage ? `- ${formData.tenth_percentage}%` : ""}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">12th Details</span>
                    <span className="font-semibold text-right text-foreground uppercase">
                      {formData.twelfth_board?.toUpperCase()} ({formData.twelfth_medium?.toUpperCase()}) {formData.twelfth_percentage ? `- ${formData.twelfth_percentage}%` : ""}
                    </span>
                  </div>

                  <div className="flex justify-between items-start gap-2 pt-2 border-t border-border/40">
                    <span className="text-muted-foreground font-medium">ICSI Registration Fees</span>
                    <span className="font-semibold text-right text-foreground capitalize">
                      {formData.icsi_fees_payment === "pay_through_institute"
                        ? "Pay through Institute"
                        : "Pay directly to ICSI"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: Payment & Fee Summary */}
              <div
                className="rounded-2xl p-5 sm:p-6 space-y-3.5 print-shadow-none"
                style={{ background: T.card, border: `1px solid ${T.border}` }}
              >
                <div className="flex items-center gap-2 pb-3 border-b border-border/60">
                  <CreditCard className="w-5 h-5 text-amber-600 shrink-0" />
                  <h3 className="font-bold text-base text-foreground" style={{ fontFamily: T.headingFont }}>
                    Payment & Fee Summary
                  </h3>
                </div>

                <div className="space-y-2.5 text-xs sm:text-sm">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Payment Plan</span>
                    <span className="font-bold text-right text-foreground capitalize">
                      {formData.payment_type === "token"
                        ? "Token Payment Plan"
                        : formData.payment_type === "finance"
                          ? "SchoFee 0% Education Loan"
                          : "Full Payment Plan"}
                    </span>
                  </div>

                  {formData.payment_type === "finance" && (
                    <>
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-muted-foreground font-medium">Loan Application Status</span>
                        <Badge className="bg-emerald-600 text-white text-[11px] font-bold">
                          {financeApplication?.status || "ENROLLED"}
                        </Badge>
                      </div>
                      {financeApplication?.loan_application_code && (
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-muted-foreground font-medium">SchoFee Loan Code</span>
                          <span className="font-mono font-bold text-right text-indigo-600">
                            {financeApplication.loan_application_code}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-muted-foreground font-medium">Loan Tenure &amp; EMI</span>
                        <span className="font-bold text-right text-indigo-700 dark:text-indigo-400">
                          {financeApplication?.number_of_emis || financeTenure} mos • ₹
                          {Number(
                            financeApplication?.estimated_emi_amount ||
                              Math.round(Math.max(0, (Number(totalFeesAmount) || 0) - financeDownPayment) / financeTenure)
                          ).toLocaleString("en-IN")}
                          /mo
                        </span>
                      </div>
                    </>
                  )}

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Payment Mode</span>
                    <span className="font-semibold text-right text-foreground uppercase">
                      {formData.payment_type === "finance"
                        ? "SchoFee Education Loan"
                        : formData.payment_mode === "cash"
                        ? "Cash"
                        : formData.payment_mode === "cheque"
                        ? `Cheque ${formData.cheque_no ? `(#${formData.cheque_no})` : ""}`
                        : "Online / Bank Transfer"}
                    </span>
                  </div>

                  {(totalFeesAmount != null || matchedFee) && (
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-muted-foreground font-medium">Total Institute Fee</span>
                      <span className="font-semibold text-right text-foreground">
                        {totalFeesAmount != null
                          ? formatCurrency(Number(totalFeesAmount))
                          : formatCurrency(getInstituteFee(matchedFee, formData.course, formData.group_module))}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-start gap-2">
                    <span className="text-muted-foreground font-medium">Recorded Payment / Token</span>
                    <span className="font-bold text-right text-emerald-600 text-sm sm:text-base">
                      {paymentAmount ? formatCurrency(Number(paymentAmount)) : "—"}
                    </span>
                  </div>

                  {remainingFeesAmount != null && (
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-muted-foreground font-medium">Remaining Balance</span>
                      <span className="font-bold text-right text-amber-700 dark:text-amber-400">
                        {formatCurrency(Number(remainingFeesAmount))}
                      </span>
                    </div>
                  )}

                  {transactionId && (
                    <div className="flex justify-between items-start gap-2 pt-2 border-t border-border/40">
                      <span className="text-muted-foreground font-medium">Transaction / Ref ID</span>
                      <span className="font-mono font-semibold text-right text-foreground">
                        {transactionId}
                      </span>
                    </div>
                  )}

                  {razorpayPaymentLink && ( 
                    <div className="pt-2 no-print">
                      <a
                        href={razorpayPaymentLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-black bg-amber-400 hover:bg-amber-500 shadow-sm transition-all cursor-pointer"
                      >
                        <span>Pay via Razorpay Link</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Card 4: Submitted Documents Status */}
              <div
                className="rounded-2xl p-5 sm:p-6 space-y-3.5 print-shadow-none"
                style={{ background: T.card, border: `1px solid ${T.border}` }}
              >
                <div className="flex items-center gap-2 pb-3 border-b border-border/60">
                  <FileCheck className="w-5 h-5 text-amber-600 shrink-0" />
                  <h3 className="font-bold text-base text-foreground" style={{ fontFamily: T.headingFont }}>
                    Submitted Documents Status
                  </h3>
                </div>

                <div className="space-y-2 text-xs sm:text-sm">
                  {[
                    { label: "Signature Upload", file: docSignature, existing: existingDocs.doc_signature },
                    { label: "Passport Photo", file: docPhoto, existing: existingDocs.doc_photo },
                    { label: "Aadhar / ID Card", file: docIdCard, existing: existingDocs.doc_id_card },
                    { label: "10th Marksheet", file: docDobCertificate, existing: existingDocs.doc_dob_certificate },
                    { label: "12th Marksheet / Passing", file: doc12thMarkSheet, existing: existingDocs.doc_twelfth_marksheet },
                    { label: "12th Receipt / Hall Ticket", file: doc12thReceipt, existing: existingDocs.doc_twelfth_receipt },
                    { label: "PAN Card", file: docPanCard, existing: existingDocs.doc_pan_card },
                    { label: "Payment Proof / Receipt", file: paymentScreenshot, existing: existingPaymentScreenshot },
                  ].map((doc, idx) => {
                    const hasDoc = Boolean(doc.file || doc.existing);
                    return (
                      <div key={idx} className="flex justify-between items-center py-1 border-b border-border/30 last:border-0">
                        <span className="text-muted-foreground">{doc.label}</span>
                        <span className={`font-semibold inline-flex items-center gap-1 text-xs ${hasDoc ? "text-emerald-700" : "text-gray-400"}`}>
                          {hasDoc ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Uploaded</span>
                            </>
                          ) : (
                            <span>Not Provided</span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* ── Action Buttons Footer Bar ── */}
            <div className="flex items-center justify-between gap-3 pt-4 border-t border-border/60 no-print">
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleStartNewAdmission}
                  className="h-11 px-4 font-semibold text-muted-foreground hover:text-foreground gap-1.5"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Submit Another Admission</span>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleNext} noValidate className="space-y-5 sm:space-y-6">
          {/* ════════════════════════════════════════════════════════ */}
          {/*  STEP 1: PERSONAL INFO                                 */}
          {/* ════════════════════════════════════════════════════════ */}
          {currentStep === 1 && (
            <>
              {/* ── Autofilled Profile Notice Banner ── */}
              {isSetupCompleted && (
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-blue-50/80 border border-blue-200 text-blue-900 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-200">
                  <Info className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                  <div className="text-xs sm:text-sm space-y-0.5">
                    <p className="font-bold">Profile Details Locked</p>
                    <p className="text-blue-800/90 dark:text-blue-300/90 leading-relaxed">
                      Admission setup has been completed. Pre-filled personal, contact, address, and academic details cannot be edited.
                    </p>
                  </div>
                </div>
              )}

          {/* ════════════════════════════════════════════════════════ */}
          {/*  QUALIFICATION & LEVEL SELECTION                       */}
          {/* ════════════════════════════════════════════════════════ */}
          <SectionCard icon={GraduationCap} title="Qualification & Level Selection">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Current Qualification <span style={{ color: T.error }}>*</span>
                </Label>
                <Select
                  value={formData.qualification}
                  onValueChange={(val) => handleChange("qualification", val)}
                  disabled={isFieldLocked("qualification")}
                >
                  <SelectTrigger className={errorInputClass(Boolean(fieldErrors.qualification), "h-10 sm:h-11 text-sm")}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUALIFICATION_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError message={fieldErrors.qualification} />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Level (Course) <span style={{ color: T.error }}>*</span>
                </Label>
                <Select
                  value={formData.course}
                  onValueChange={(val) => handleChange("course", val)}
                  disabled={isFieldLocked("course")}
                >
                  <SelectTrigger className={errorInputClass(Boolean(fieldErrors.course), "h-10 sm:h-11 text-sm")}>
                    <SelectValue placeholder="Select Level">
                      {getCourseLabel(formData.course)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {getAllowedCoursesForQualification(formData.qualification, formData.course).map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError message={fieldErrors.course} />
              </div>
            </div>
          </SectionCard>

          {/* ════════════════════════════════════════════════════════ */}
          {/*  PERSONAL INFORMATION                                */}
          {/* ════════════════════════════════════════════════════════ */}
          <SectionCard icon={User} title="Personal Information">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  First Name <span style={{ color: T.error }}>*</span>
                </Label>
                <Input
                  required
                  maxLength={100}
                  value={formData.first_name}
                  onChange={(e) => handleChange("first_name", e.target.value)}
                  disabled={isFieldLocked("first_name")}
                  className={errorInputClass(Boolean(fieldErrors.first_name), "h-10 sm:h-11 text-sm uppercase")}
                  style={{ textTransform: "uppercase" }}
                  placeholder="E.G. TULSI"
                />
                <FieldError message={fieldErrors.first_name} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Surname <span style={{ color: T.error }}>*</span>
                </Label>
                <Input
                  required
                  maxLength={100}
                  value={formData.surname}
                  onChange={(e) => handleChange("surname", e.target.value)}
                  disabled={isFieldLocked("surname")}
                  className={errorInputClass(Boolean(fieldErrors.surname), "h-10 sm:h-11 text-sm uppercase")}
                  style={{ textTransform: "uppercase" }}
                  placeholder="E.G. KERAI"
                />
                <FieldError message={fieldErrors.surname} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Father's Name <span style={{ color: T.error }}>*</span>
                </Label>
                <Input
                  required
                  maxLength={100}
                  value={formData.father_name}
                  onChange={(e) => handleChange("father_name", e.target.value)}
                  disabled={isFieldLocked("father_name")}
                  className={errorInputClass(Boolean(fieldErrors.father_name), "h-10 sm:h-11 text-sm uppercase")}
                  style={{ textTransform: "uppercase" }}
                  placeholder="E.G. HARJI"
                />
                <FieldError message={fieldErrors.father_name} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Mother's Name <span style={{ color: T.error }}>*</span>
                </Label>
                <Input
                  required
                  maxLength={100}
                  value={formData.mother_name}
                  onChange={(e) => handleChange("mother_name", e.target.value)}
                  disabled={isFieldLocked("mother_name")}
                  className={errorInputClass(Boolean(fieldErrors.mother_name), "h-10 sm:h-11 text-sm uppercase")}
                  style={{ textTransform: "uppercase" }}
                  placeholder="E.G. JASHUBEN"
                />
                <FieldError message={fieldErrors.mother_name} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Date of Birth <span style={{ color: T.error }}>*</span>
                </Label>
                <Input
                  required
                  type="date"
                  max={new Date().toISOString().split("T")[0]}
                  value={formData.dob}
                  onChange={(e) => handleChange("dob", e.target.value)}
                  disabled={isFieldLocked("dob")}
                  className={errorInputClass(Boolean(fieldErrors.dob), "h-10 sm:h-11 text-sm uppercase")}
                />
                <FieldError message={fieldErrors.dob} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Category <span style={{ color: T.error }}>*</span>
                </Label>
                <Select
                  value={formData.category}
                  onValueChange={(val) => handleChange("category", val)}
                  disabled={isFieldLocked("category")}
                >
                  <SelectTrigger className="h-10 sm:h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gen">General</SelectItem>
                    <SelectItem value="obc">OBC</SelectItem>
                    <SelectItem value="sc_st">SC / ST</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Contact info sub-section */}
            <div className="mt-6 pt-6" style={{ borderTop: `1px solid ${T.border}` }}>
              <SubSection icon={Phone} title="Contact Details" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Student Phone <span style={{ color: T.error }}>*</span>
                    </Label>
                    {/* {formData.phone_student && (
                      <button
                        type="button"
                        onClick={() => handleAutoFetch(formData.phone_student)}
                        className="text-[11px] font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                        style={{ color: T.primaryDark }}
                      >
                        <Search className="w-3 h-3" /> Auto-fill from phone
                      </button>
                    )} */}
                  </div>
                  <Input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={formData.phone_student}
                    onChange={(e) => handleChange("phone_student", e.target.value)}
                    disabled={isFieldLocked("phone_student")}
                    className={errorInputClass(Boolean(fieldErrors.phone_student), "h-10 sm:h-11 text-sm uppercase")}
                    placeholder="E.G. 9954563258"
                  />
                  <FieldError message={fieldErrors.phone_student} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    Father's Phone <span style={{ color: T.error }}>*</span>
                  </Label>
                  <Input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={formData.phone_father}
                    onChange={(e) => handleChange("phone_father", e.target.value)}
                    disabled={isFieldLocked("phone_father")}
                    className={errorInputClass(Boolean(fieldErrors.phone_father), "h-10 sm:h-11 text-sm uppercase")}
                    placeholder="E.G. 9978221566"
                  />
                  <FieldError message={fieldErrors.phone_father} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    Mother's Phone
                  </Label>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={formData.phone_student_2}
                    onChange={(e) => handleChange("phone_student_2", e.target.value)}
                    disabled={isFieldLocked("phone_student_2")}
                    className={errorInputClass(Boolean(fieldErrors.phone_student_2), "h-10 sm:h-11 text-sm uppercase")}
                    placeholder="E.G. 9825012345"
                  />
                  <FieldError message={fieldErrors.phone_student_2} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    Student Email <span style={{ color: T.error }}>*</span>
                  </Label>
                  <Input
                    required
                    type="email"
                    maxLength={150}
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    disabled={isFieldLocked("email")}
                    className={errorInputClass(Boolean(fieldErrors.email), "h-10 sm:h-11 text-sm lowercase")}
                    placeholder="e.g. tulsi@gmail.com"
                  />
                  <FieldError message={fieldErrors.email} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    Parent Email <span style={{ color: T.error }}>*</span>
                  </Label>
                  <Input
                    required
                    type="email"
                    maxLength={150}
                    value={formData.email_parent}
                    onChange={(e) => handleChange("email_parent", e.target.value)}
                    disabled={isFieldLocked("email_parent")}
                    className={errorInputClass(Boolean(fieldErrors.email_parent), "h-10 sm:h-11 text-sm lowercase")}
                    placeholder="e.g. parent@gmail.com"
                  />
                  <FieldError message={fieldErrors.email_parent} />
                </div>
              </div>
            </div>
          </SectionCard>
          {/* ════════════════════════════════════════════════════════ */}
          {/*  ADDRESS DETAILS                                       */}
          {/* ════════════════════════════════════════════════════════ */}
          <SectionCard icon={MapPin} title="Address Details">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Street Address <span style={{ color: T.error }}>*</span>
                </Label>
                <Input
                  required
                  maxLength={250}
                  value={formData.street}
                  onChange={(e) => handleChange("street", e.target.value)}
                  disabled={isFieldLocked("street")}
                  className={errorInputClass(Boolean(fieldErrors.street), "h-10 sm:h-11 text-sm uppercase")}
                  style={{ textTransform: "uppercase" }}
                  placeholder="E.G. 45, MAIN ROAD"
                />
                <FieldError message={fieldErrors.street} />
              </div>
              <LocationSelectField
                label="State"
                value={formData.state}
                options={indianStates}
                loading={statesLoading}
                locked={isFieldLocked("state")}
                isManual={manualState}
                onManualChange={(manual) => {
                  setManualState(manual);
                  setManualCity(false);
                }}
                onChange={(val) => handleChange("state", val)}
                error={fieldErrors.state}
                placeholder="Select State"
                loadingPlaceholder="Loading states..."
                manualPlaceholder="E.G. GUJARAT"
              />
              <LocationSelectField
                label="City"
                value={formData.city}
                options={indianCities}
                loading={citiesLoading}
                disabled={!formData.state}
                locked={isFieldLocked("city")}
                isManual={manualCity}
                onManualChange={setManualCity}
                onChange={(val) => handleChange("city", val)}
                error={fieldErrors.city}
                placeholder={!formData.state ? "Select State first" : "Select City"}
                loadingPlaceholder="Loading cities..."
                manualPlaceholder="E.G. BHUJ"
              />
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Pincode <span style={{ color: T.error }}>*</span>
                </Label>
                <Input
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={formData.pincode}
                  onChange={(e) => handleChange("pincode", e.target.value)}
                  disabled={isFieldLocked("pincode")}
                  className={errorInputClass(Boolean(fieldErrors.pincode), "h-10 sm:h-11 text-sm uppercase")}
                  style={{ textTransform: "uppercase" }}
                  placeholder="E.G. 370001"
                />
                <FieldError message={fieldErrors.pincode} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Country <span style={{ color: T.error }}>*</span>
                </Label>
                <Input
                  required
                  maxLength={100}
                  value={formData.country}
                  onChange={(e) => handleChange("country", e.target.value)}
                  disabled={isFieldLocked("country")}
                  className={errorInputClass(Boolean(fieldErrors.country), "h-10 sm:h-11 text-sm uppercase")}
                  style={{ textTransform: "uppercase" }}
                  placeholder="E.G. INDIA"
                />
                <FieldError message={fieldErrors.country} />
              </div>
            </div>
          </SectionCard>
          {/* ════════════════════════════════════════════════════════ */}
          {/*  ACADEMIC BACKGROUND                                   */}
          {/* ════════════════════════════════════════════════════════ */}
          <SectionCard icon={GraduationCap} title="Past Academic Background">
            <div className="space-y-6 sm:space-y-8">
              {/* 10th */}
              <div>
                <SubSection icon={School} title="10th Standard Details" />
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 sm:p-5 rounded-xl"
                  style={{ background: `${T.primaryLight}50`, border: `1px solid ${T.border}` }}
                >
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Board <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={formData.tenth_board}
                      onValueChange={(val) => handleChange("tenth_board", val)}
                      disabled={isFieldLocked("tenth_board")}
                    >
                      <SelectTrigger className="h-10 sm:h-11 text-sm bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gseb">GSEB</SelectItem>
                        <SelectItem value="cbse">CBSE</SelectItem>
                        <SelectItem value="icse">ICSE</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Medium <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={formData.tenth_medium}
                      onValueChange={(val) => handleChange("tenth_medium", val)}
                      disabled={isFieldLocked("tenth_medium")}
                    >
                      <SelectTrigger className="h-10 sm:h-11 text-sm bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="english">English Medium</SelectItem>
                        <SelectItem value="gujarati">Gujarati Medium</SelectItem>
                        <SelectItem value="hindi">Hindi Medium</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      School Name <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={150}
                      value={formData.tenth_school}
                      onChange={(e) => handleChange("tenth_school", e.target.value)}
                      disabled={isFieldLocked("tenth_school")}
                      className={errorInputClass(Boolean(fieldErrors.tenth_school), "h-10 sm:h-11 text-sm bg-white uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="SCHOOL NAME"
                    />
                    <FieldError message={fieldErrors.tenth_school} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Coaching Institute <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={150}
                      value={formData.tenth_coaching}
                      onChange={(e) => handleChange("tenth_coaching", e.target.value)}
                      disabled={isFieldLocked("tenth_coaching")}
                      className={errorInputClass(Boolean(fieldErrors.tenth_coaching), "h-10 sm:h-11 text-sm bg-white uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="COACHING NAME"
                    />
                    <FieldError message={fieldErrors.tenth_coaching} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Percentage (%) <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      type="text"
                      inputMode="decimal"
                      maxLength={6}
                      value={formData.tenth_percentage}
                      onChange={(e) => handleChange("tenth_percentage", e.target.value)}
                      disabled={isFieldLocked("tenth_percentage")}
                      className={errorInputClass(Boolean(fieldErrors.tenth_percentage), "h-10 sm:h-11 text-sm bg-white uppercase")}
                      placeholder="E.G. 86.16"
                    />
                    <FieldError message={fieldErrors.tenth_percentage} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Percentile <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      type="text"
                      inputMode="decimal"
                      maxLength={6}
                      value={formData.tenth_percentile}
                      onChange={(e) => handleChange("tenth_percentile", e.target.value)}
                      disabled={isFieldLocked("tenth_percentile")}
                      className={errorInputClass(Boolean(fieldErrors.tenth_percentile), "h-10 sm:h-11 text-sm bg-white uppercase")}
                      placeholder="E.G. 95.42"
                    />
                    <FieldError message={fieldErrors.tenth_percentile} />
                  </div>
                </div>
              </div>

              {/* 12th */}
              <div>
                <SubSection icon={Award} title="12th Standard Details" />
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-4 sm:p-5 rounded-xl"
                  style={{ background: `${T.primaryLight}50`, border: `1px solid ${T.border}` }}
                >
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Board <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={formData.twelfth_board}
                      onValueChange={(val) => handleChange("twelfth_board", val)}
                      disabled={isFieldLocked("twelfth_board")}
                    >
                      <SelectTrigger className="h-10 sm:h-11 text-sm bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gseb">GSEB</SelectItem>
                        <SelectItem value="cbse">CBSE</SelectItem>
                        <SelectItem value="icse">ICSE</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Medium <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Select
                      value={formData.twelfth_medium}
                      onValueChange={(val) => handleChange("twelfth_medium", val)}
                      disabled={isFieldLocked("twelfth_medium")}
                    >
                      <SelectTrigger className="h-10 sm:h-11 text-sm bg-white">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="english">English Medium</SelectItem>
                        <SelectItem value="gujarati">Gujarati Medium</SelectItem>
                        <SelectItem value="hindi">Hindi Medium</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      School Name <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={150}
                      value={formData.twelfth_school}
                      onChange={(e) => handleChange("twelfth_school", e.target.value)}
                      disabled={isFieldLocked("twelfth_school")}
                      className={errorInputClass(Boolean(fieldErrors.twelfth_school), "h-10 sm:h-11 text-sm bg-white uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="SCHOOL NAME"
                    />
                    <FieldError message={fieldErrors.twelfth_school} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Coaching Institute <span style={{ color: T.error }}>*</span>
                    </Label>
                    <Input
                      required
                      maxLength={150}
                      value={formData.twelfth_coaching}
                      onChange={(e) => handleChange("twelfth_coaching", e.target.value)}
                      disabled={isFieldLocked("twelfth_coaching")}
                      className={errorInputClass(Boolean(fieldErrors.twelfth_coaching), "h-10 sm:h-11 text-sm bg-white uppercase")}
                      style={{ textTransform: "uppercase" }}
                      placeholder="COACHING NAME"
                    />
                    <FieldError message={fieldErrors.twelfth_coaching} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Percentage (%)
                    </Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      maxLength={6}
                      value={formData.twelfth_percentage}
                      onChange={(e) => handleChange("twelfth_percentage", e.target.value)}
                      disabled={isFieldLocked("twelfth_percentage")}
                      className={errorInputClass(Boolean(fieldErrors.twelfth_percentage), "h-10 sm:h-11 text-sm bg-white uppercase")}
                      placeholder="E.G. 80.16"
                    />
                    <FieldError message={fieldErrors.twelfth_percentage} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                      Percentile
                    </Label>
                    <Input
                      type="text"
                      inputMode="decimal"
                      maxLength={6}
                      value={formData.twelfth_percentile}
                      onChange={(e) => handleChange("twelfth_percentile", e.target.value)}
                      disabled={isFieldLocked("twelfth_percentile")}
                      className={errorInputClass(Boolean(fieldErrors.twelfth_percentile), "h-10 sm:h-11 text-sm bg-white uppercase")}
                      placeholder="E.G. 95.42"
                    />
                    <FieldError message={fieldErrors.twelfth_percentile} />
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>
          {/* ════════════════════════════════════════════════════════ */}
          {/*  OTHER DETAILS                                         */}
          {/* ════════════════════════════════════════════════════════ */}
          <SectionCard icon={Megaphone} title="Other Details">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Inquiry Date <span style={{ color: T.error }}>*</span>
                </Label>
                <Input
                  required
                  type="date"
                  value={formData.inquiry_date}
                  onChange={(e) => handleChange("inquiry_date", e.target.value)}
                  disabled={isFieldLocked("inquiry_date")}
                  className={errorInputClass(Boolean(fieldErrors.inquiry_date), "h-10 sm:h-11 text-sm uppercase")}
                />
                <FieldError message={fieldErrors.inquiry_date} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Branch <span style={{ color: T.error }}>*</span>
                </Label>
                <Select
                  value={formData.branch}
                  onValueChange={(val) => handleChange("branch", val)}
                  disabled={branchesLoading || isFieldLocked("branch")}
                >
                  <SelectTrigger className={errorInputClass(Boolean(fieldErrors.branch), "h-10 sm:h-11 text-sm bg-white")}>
                    <SelectValue placeholder={branchesLoading ? "Loading branches..." : "Select Branch"} />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((b) => (
                      <SelectItem key={b.value} value={String(b.value)}>
                        {b.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError message={fieldErrors.branch} />
              </div>
            </div>
            <div className="mt-5 pt-5" style={{ borderTop: `1px solid ${T.border}` }}>
              <IncentiveAttributionFields
                branchId={formData.branch || undefined}
                incentiveSource={formData.incentive_source}
                school={formData.school}
                schoolNameManual={formData.school_name_manual}
                teleCaller={formData.tele_caller}
                counsellor={formData.counsellor}
                salesPerson={formData.sales_person}
                frontDesk={formData.front_desk}
                onChange={(field, val) => handleChange(field, val)}
                onMetaChange={setIncentiveMeta}
                errors={{
                  incentive_source: fieldErrors.incentive_source,
                  school: fieldErrors.school,
                  school_name_manual: fieldErrors.school_name_manual,
                }}
                disabled={isFieldLocked("incentive_source")}
                accentColor={T.error}
              />
            </div>
          </SectionCard>
              <div className="flex justify-end pt-4">
                {isSetupCompleted ? (
                  <Button
                    type="button"
                    onClick={nextStep}
                    className="h-12 px-8 font-semibold"
                    style={{ background: T.primary, color: T.black }}
                  >
                    Next: Course Info
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={loading}
                    className="h-12 px-8 font-semibold"
                    style={{ background: T.primary, color: T.black }}
                  >
                    {loading ? (
                      <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Saving...</>
                    ) : (
                      "Next: Course Info"
                    )}
                  </Button>
                )}
              </div>
            </>
          )}

          {/* ════════════════════════════════════════════════════════ */}
          {/*  STEP 2: COURSE & ACADEMIC INFO                        */}
          {/* ════════════════════════════════════════════════════════ */}
          {currentStep === 2 && (
            <>
              {/* ── View-Only / Payment Retry Notice Banner ── */}
              {isStep2Completed && (
                isPaymentRetryRequired ? (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-300 dark:border-red-700/60 text-red-950 dark:text-red-200">
                    <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 shrink-0" />
                    <div className="text-xs sm:text-sm space-y-0.5">
                      <p className="font-bold">
                        {isCashRejected
                          ? "Previous Cash Payment Rejected — Select New Payment Mode"
                          : "Previous Payment Bounced — Select New Payment Mode"}
                      </p>
                      <p className="text-red-800/90 dark:text-red-300/90 leading-relaxed">
                        {isCashRejected ? (
                          <>
                            Your previous cash payment was rejected. Please select <strong>Cash</strong>, <strong>Cheque</strong>, or <strong>Online Payment</strong> below to make a new payment.
                          </>
                        ) : (
                          <>
                            Your previous cheque payment bounced. Please select <strong>Cash</strong> or <strong>Online Payment</strong> below to make a new payment.
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-300 dark:border-amber-700/60 text-amber-950 dark:text-amber-200">
                    <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <div className="text-xs sm:text-sm space-y-0.5">
                      <p className="font-bold">Course & Payment Plan Finalized (View Only)</p>
                      <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                        Your course selection and fee structure have been submitted. Changes cannot be made in this step. Review your plan details and payment history below.
                      </p>
                    </div>
                  </div>
                )
              )}

          {/* ════════════════════════════════════════════════════════ */}
          {/*  ACADEMIC PREFERENCES                                  */}
          {/* ════════════════════════════════════════════════════════ */}
          <SectionCard icon={GraduationCap} title="Academic Preferences">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {/* Qualification (Locked from Step 1) */}
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Current Qualification <span style={{ color: T.error }}>*</span>
                  <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">(Selected in Step 1)</span>
                </Label>
                <Select
                  value={formData.qualification}
                  onValueChange={(val) => handleChange("qualification", val)}
                  disabled
                >
                  <SelectTrigger className="h-10 sm:h-11 text-sm bg-muted/50 cursor-not-allowed">
                    <SelectValue placeholder="Select Qualification">
                      {getQualificationLabel(formData.qualification)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {QUALIFICATION_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {/* Level / Course (Locked from Step 1) */}
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Level (Course) <span style={{ color: T.error }}>*</span>
                  <span className="ml-1.5 text-[10px] font-normal text-muted-foreground">(Selected in Step 1)</span>
                </Label>
                <Select
                  value={formData.course}
                  onValueChange={(val) => handleChange("course", val)}
                  disabled
                >
                  <SelectTrigger className="h-10 sm:h-11 text-sm bg-muted/50 cursor-not-allowed">
                    <SelectValue placeholder="Select Level">
                      {getCourseLabel(formData.course)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {getAllowedCoursesForQualification(formData.qualification, formData.course).map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Batch Attempt
                </Label>
                <Select
                  value={formData.batch_attempt}
                  onValueChange={(val) => handleChange("batch_attempt", val)}
                  disabled={isFieldLocked("batch_attempt") || isStep2Completed}
                >
                  <SelectTrigger className="h-10 sm:h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {formData.course === "cseet" ? (
                      <>
                        <SelectItem value="june">June</SelectItem>
                        <SelectItem value="oct">October</SelectItem>
                        <SelectItem value="feb">February</SelectItem>
                      </>
                    ) : (
                      <>
                        <SelectItem value="june">June</SelectItem>
                        <SelectItem value="dec">December</SelectItem>
                      </>
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Attempt Year <span style={{ color: T.error }}>*</span>
                </Label>
                <Select
                  value={formData.attempt_year}
                  onValueChange={(val) => handleChange("attempt_year", val)}
                  disabled={isFieldLocked("attempt_year") || isStep2Completed}
                >
                  <SelectTrigger className="h-10 sm:h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableYears.map((y) => (
                      <SelectItem key={y} value={y}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Group Module
                </Label>
                <Select
                  value={formData.group_module}
                  onValueChange={(val) => handleChange("group_module", val)}
                  disabled={isFieldLocked("group_module") || isStep2Completed}
                >
                  <SelectTrigger className="h-10 sm:h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {availableModuleOptions.map((opt: ModuleOption) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                  Payment Type <span style={{ color: T.error }}>*</span>
                </Label>
                <Select
                  value={formData.payment_type}
                  onValueChange={(val) => handleChange("payment_type", val)}
                  disabled={isFieldLocked("payment_type") || isStep2Completed}
                >
                  <SelectTrigger className="h-10 sm:h-11 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full_payment">Full Payment</SelectItem>
                    <SelectItem value="token">Token Payment</SelectItem>
                    <SelectItem value="finance">Installment / Finance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {(formData.payment_type === "token" || formData.payment_type === "full_payment") && (
                <div className="space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    {formData.payment_type === "token" ? "Token Payment Mode" : "Payment Mode"}{" "}
                    <span style={{ color: T.error }}>*</span>
                  </Label>
                  <Select
                    value={
                      isPaymentBounced && formData.payment_mode === "cheque"
                        ? ""
                        : formData.payment_mode || (isPaymentRetryRequired ? "" : "online")
                    }
                    onValueChange={(val) => handleChange("payment_mode", val)}
                    disabled={
                      isFieldLocked("payment_mode") ||
                      (isStep2Completed && !canChangePaymentMode && !isPaymentRetryRequired)
                    }
                  >
                    <SelectTrigger className={errorInputClass(Boolean(fieldErrors.payment_mode), "h-10 sm:h-11 text-sm")}>
                      <SelectValue
                        placeholder={
                          isCashRejected
                            ? "Select Cash, Cheque, or Online Payment"
                            : isPaymentBounced
                              ? "Select Cash or Online Payment"
                              : "Select Payment Mode"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cash">Cash</SelectItem>
                      {!isPaymentBounced && <SelectItem value="cheque">Cheque</SelectItem>}
                      <SelectItem value="online">Online Payment</SelectItem>
                    </SelectContent>
                  </Select>
                  <FieldError message={fieldErrors.payment_mode} />
                  {isPaymentRetryRequired && !fieldErrors.payment_mode && (
                    <p className="text-[11px] font-medium text-red-600">
                      {isCashRejected
                        ? "Cash payment rejected: choose Cash, Cheque, or Online Payment to proceed."
                        : "Payment bounced: choose Cash or Online Payment to proceed."}
                    </p>
                  )}
                  {isStep2Completed && canChangePaymentMode && formData.payment_mode === "online" && (
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={generatingPaymentLink}
                        onClick={() => handleUpdatePaymentModeOrLink("online")}
                        className="h-8 text-xs font-semibold gap-1.5"
                      >
                        {generatingPaymentLink ? (
                          <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating...</>
                        ) : (
                          <><Link2 className="w-3.5 h-3.5" /> Generate New Payment Link</>
                        )}
                      </Button>
                      {razorpayPaymentLink && (
                        <a
                          href={razorpayPaymentLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline"
                        >
                          Open Link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}
              {formData.payment_type !== "finance" && (
                <div className="space-y-1.5">
                  <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                    ICSI Fees Payment <span style={{ color: T.error }}>*</span>
                  </Label>
                  <Select
                    value={formData.icsi_fees_payment}
                    onValueChange={(val) => handleChange("icsi_fees_payment", val)}
                    disabled={isFieldLocked("icsi_fees_payment") || isStep2Completed}
                  >
                    <SelectTrigger className="h-10 sm:h-11 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pay_yourself">Pay Yourself</SelectItem>
                      <SelectItem value="pay_through_institute">Pay through Insight Institute</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {formData.course === "cseet" && (
                <div className="col-span-full mt-2 p-4 rounded-2xl border-2 transition-all duration-200 bg-gradient-to-r from-purple-500/5 to-indigo-500/5 dark:from-purple-950/20 dark:to-indigo-950/20 border-purple-200 dark:border-purple-800">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-semibold text-sm sm:text-base text-purple-950 dark:text-purple-100">
                          CSEET + CS Executive Combo Offer
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300 border border-purple-300 dark:border-purple-700 uppercase tracking-wide">
                          Special Package
                        </span>
                      </div>
                      <p className="text-xs text-purple-800/80 dark:text-purple-300/80 leading-relaxed max-w-xl">
                        Enroll in both CSEET and the subsequent CS Executive batch together with direct combo package pricing.
                      </p>
                      {formData.combo_offer && comboFutureBatchPreview && (
                        <div className="mt-2.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-100/70 dark:bg-purple-900/40 text-purple-900 dark:text-purple-200 text-xs border border-purple-200/60">
                          <span className="font-semibold">Future CS Executive Batch:</span>
                          <span>{comboFutureBatchPreview.attempt} {comboFutureBatchPreview.year}</span>
                        </div>
                      )}
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.combo_offer)}
                        disabled={isFieldLocked("combo_offer") || isStep2Completed}
                        onChange={(e) => handleChange("combo_offer", e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                </div>
              )}
            </div>
          </SectionCard>

          {/* ════════════════════════════════════════════════════════ */}
          {/*  FEE BREAKDOWN                                         */}
          {/* ════════════════════════════════════════════════════════ */}
          <SectionCard icon={CreditCard} title="Fee Breakdown">
            <div className="space-y-4">
              {loadingFees && !matchedFee ? (
                <div className="flex items-center justify-center py-8 gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: T.primaryDark }} />
                  <span>Loading fee structure...</span>
                </div>
              ) : matchedFee ? (
                <>
                  {/* Level & Structure Info Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/30 border border-border/40">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-muted-foreground">Fee Structure</span>
                      {(matchedFee.is_combo || Boolean(matchedFee.name && /combo/i.test(matchedFee.name))) && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300 border border-purple-300 dark:border-purple-700">
                          Combo Offer (CSEET + Executive)
                        </span>
                      )}
                    </div>
                    {feeCandidates.length > 1 ? (
                      <Select
                        value={String(matchedFee.id)}
                        disabled={isFieldLocked("fee_structure") || isStep2Completed}
                        onValueChange={(val) => {
                          const chosen = feeCandidates.find((c) => String(c.id) === String(val));
                          if (chosen) {
                            setMatchedFee(chosen);
                            setFormData((prev) => ({ ...prev, fee_structure: String(chosen.id) }));
                          }
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs sm:text-sm font-semibold w-auto min-w-[200px] bg-background">
                          <SelectValue placeholder="Select Fee Structure" />
                        </SelectTrigger>
                        <SelectContent>
                          {feeCandidates.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>
                              {c.name || c.level_name || `Structure #${c.id}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <div className="text-left sm:text-right">
                        <span className="text-sm font-semibold text-foreground">
                          {matchedFee.name || matchedFee.level_name || "—"}
                        </span>
                        {matchedFee.name && matchedFee.level_name && (
                          <span className="text-xs text-muted-foreground block">
                            Level: {matchedFee.level_name}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ── SchoFee Finance Fee Structure Breakdown ── */}
                  {formData.payment_type === "finance" ? (() => {
                    const instituteFee = getInstituteFee(matchedFee, formData.course, formData.group_module);
                    const regFee = getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates);
                    const examFee =
                      getIcsiExamFees(matchedFee, feeCandidates) *
                      (formData.course !== "cseet" && (formData.group_module === "both" || formData.group_module === "all")
                        ? detectedModuleCount
                        : 1);
                    const icsiTotal = regFee + examFee;
                    const fallbackTotal = instituteFee + icsiTotal;

                    return (
                      <div className="space-y-4">
                        <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900 overflow-hidden bg-indigo-50/30 dark:bg-indigo-950/15">
                          <div className="px-4 py-2.5 bg-indigo-100/60 dark:bg-indigo-900/30 border-b border-indigo-200/60 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full bg-indigo-600" />
                              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-900 dark:text-indigo-200">
                                SchoFee Education Loan Fee Structure
                              </span>
                            </div>
                            {formData.category === "sc_st" && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                SC/ST 50% ICSI Concession
                              </span>
                            )}
                          </div>
                          <div className="p-4 space-y-2.5 text-sm">
                            {/* <div className="flex justify-between items-center">
                              <span className="text-muted-foreground">Insight Institute Fee</span>
                              <span className="font-medium text-foreground">
                                {formatCurrency(Number(selectedPlan?.institute_base_amount ?? instituteFee))}
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-muted-foreground">ICSI Fees (Registration + Exam)</span>
                              <span className="font-medium text-foreground">
                                {formatCurrency(Number(selectedPlan?.icsi_fees_amount ?? icsiTotal))}
                              </span>
                            </div>
                            <div className="flex justify-between items-center pt-2 border-t border-indigo-200/50">
                              <span className="font-semibold text-foreground">SchoFee Base Amount</span>
                              <span className="font-semibold text-foreground">
                                {formatCurrency(Number(selectedPlan?.schofee_base_amount ?? fallbackTotal))}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-xs text-muted-foreground">
                              <span>
                                Installment Charge ({Number(matchedFee.installment_charge_percent ?? 1).toFixed(2)}% / installment)
                              </span>
                              <span>Included in EMI plan</span>
                            </div>
                            {selectedPlan?.schofee_processing_fee_amount != null && (
                              <div className="flex justify-between items-center text-xs text-muted-foreground">
                                <span>
                                  Processing Fee ({Number(selectedPlan.schofee_processing_fee_percent ?? matchedFee.schofee_processing_fee_percent ?? 1).toFixed(2)}%)
                                </span>
                                <span className="font-medium text-foreground">
                                  {formatCurrency(Number(selectedPlan.schofee_processing_fee_amount))}
                                </span>
                              </div>
                            )} */}

                            {effectiveFinanceMonthPlans.length > 0 && (
                              <div className="space-y-2">
                                <span className="text-xs font-semibold text-foreground block">
                                  Available Month-Wise SchoFee Plans
                                </span>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {effectiveFinanceMonthPlans.map((plan) => (
                                    <div
                                      key={`${plan.months}-${plan.name || plan.id}`}
                                      className="text-left rounded-xl border border-border bg-card p-3"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-foreground">
                                          {plan.months} Months
                                        </span>
                                        {(plan.schofee_course_id || plan.is_synced) && (
                                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700">
                                            Synced
                                          </span>
                                        )}
                                      </div>
                                      {plan.name && (
                                        <span className="text-[10px] text-muted-foreground block truncate mt-0.5">
                                          {plan.name}
                                        </span>
                                      )}
                                      <div className="flex items-baseline justify-between gap-2 mt-2">
                                        <span className="text-[11px] text-muted-foreground">
                                          Total: <strong className="text-foreground">{formatCurrency(Number(plan.schofee_total_amount || 0))}</strong>
                                        </span>
                                        <span className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                                          {formatCurrency(Number(plan.schofee_per_installment_amount || 0))}/mo
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="flex items-start gap-2 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 px-3 py-2 text-xs text-indigo-900 dark:text-indigo-200">
                              <Info className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                              <span>
                                You will select your preferred installment month option in Step 2 (Loan Application) of the SchoFee form.
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })() : (
                  <>
                  {/* ── Pay to Institute Section ── */}
                  <div className="rounded-xl border border-border/50 overflow-hidden">
                    <div className="px-4 py-2.5 bg-muted/20 border-b border-border/40">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: T.primaryDark }} />
                        <span className="text-xs font-semibold uppercase tracking-wider text-foreground/80">
                          Pay to Insight Institute
                        </span>
                      </div>
                    </div>
                    <div className="p-4 space-y-2.5">
                      {/* CSEET: Institute Fee */}
                      {formData.course === "cseet" && (
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-muted-foreground">Insight Institute Fee</span>
                          <span className="font-medium text-foreground">
                            {formatCurrency(getInstituteFee(matchedFee, formData.course, formData.group_module))}
                          </span>
                        </div>
                      )}

                      {/* CS Exec / Prof: Module-based Institute Fees */}
                      {formData.course !== "cseet" && (
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-muted-foreground">
                            Insight Institute Fee (
                            {availableModuleOptions.find((o: ModuleOption) => o.value === formData.group_module)?.label ||
                              (formData.group_module === "both"
                                ? (detectedModuleCount === 2 ? "Both Modules" : "All Modules")
                                : formData.group_module.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()))}
                            )
                          </span>
                          <span className="font-medium text-foreground">
                            {formatCurrency(getInstituteFee(matchedFee, formData.course, formData.group_module))}
                          </span>
                        </div>
                      )}

                      {/* ICSI fees included when paying through institute */}
                      {formData.icsi_fees_payment === "pay_through_institute" && (
                        <>
                          {formData.category === "sc_st" && (
                            <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-md px-2.5 py-1.5">
                              <span className="font-medium">SC / ST ICSI Fee Concession</span>
                              <span className="font-semibold">50% Off Applied</span>
                            </div>
                          )}
                          {formData.course === "cseet" && (
                            <>
                              <div className="flex justify-between items-center text-sm">
                                <span className="text-muted-foreground">ICSI Registration Fees</span>
                                <span className="font-medium text-foreground">
                                  {formatCurrency(getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates))}
                                </span>
                              </div>
                              <div className="flex justify-between items-center text-sm">
                                <span className="text-muted-foreground">ICSI Exam Fees</span>
                                <span className="font-medium text-foreground">
                                  {formatCurrency(getIcsiExamFees(matchedFee, feeCandidates))}
                                </span>
                              </div>
                            </>
                          )}
                          {formData.course === "cs_executive" && (
                            <>
                              {formData.qualification === "cseet_pass" && (
                                <div className="flex justify-between items-center text-sm">
                                  <span className="text-muted-foreground">ICSI Reg. Fees (Via CSEET)</span>
                                  <span className="font-medium text-foreground">
                                    {formatCurrency(getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates))}
                                  </span>
                                </div>
                              )}
                              {["graduate", "post_graduate"].includes(formData.qualification) && (
                                <div className="flex justify-between items-center text-sm">
                                  <span className="text-muted-foreground">ICSI Reg. Fees (Direct Entry)</span>
                                  <span className="font-medium text-foreground">
                                    {formatCurrency(getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates))}
                                  </span>
                                </div>
                              )}
                            </>
                          )}
                          {formData.course === "cs_professional" && (
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-muted-foreground">ICSI Registration Fees</span>
                              <span className="font-medium text-foreground">
                                {formatCurrency(getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates))}
                              </span>
                            </div>
                          )}
                          {formData.course !== "cseet" && (
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-muted-foreground">ICSI Exam Fees (Per Module)</span>
                              <span className="font-medium text-foreground">
                                {formatCurrency(getIcsiExamFees(matchedFee, feeCandidates) * (formData.course !== "cseet" && (formData.group_module === "both" || formData.group_module === "all") ? detectedModuleCount : 1))}
                              </span>
                            </div>
                          )}
                        </>
                      )}

                      {/* ── Total Payable / Payment Breakdown ── */}
                      {(() => {
                        const instituteFee = getInstituteFee(matchedFee, formData.course, formData.group_module);
                        let totalPayable = instituteFee;
                        if (formData.icsi_fees_payment === "pay_through_institute") {
                          const regFee = getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates);
                          const examFee = getIcsiExamFees(matchedFee, feeCandidates) * (formData.course !== "cseet" && (formData.group_module === "both" || formData.group_module === "all") ? detectedModuleCount : 1);
                          totalPayable += regFee + examFee;
                        }
                        const tokenAmt = Number(matchedFee?.token_amount || 0);
                        const remainingFees = Math.max(0, instituteFee - tokenAmt);

                        if (formData.payment_type === "token") {
                          return (
                            <div className="pt-3 mt-1 border-t border-border/50 space-y-3">
                              <div className="flex justify-between items-center text-sm">
                                <span className="text-muted-foreground">Insight Institute Course Fee</span>
                                <span className="font-medium text-foreground">{formatCurrency(instituteFee)}</span>
                              </div>
                              <div className="flex justify-between items-center text-sm bg-amber-500/10 dark:bg-amber-500/20 px-3 py-2 rounded-lg border border-amber-300/60">
                                <div>
                                  <span className="font-semibold text-amber-900 dark:text-amber-200 block">Token Amount (Payable Now)</span>
                                  <span className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                                    {formData.payment_mode === "cash"
                                      ? "Cash payment at branch office"
                                      : formData.payment_mode === "cheque"
                                        ? "Cheque payment at branch office"
                                        : formData.payment_mode === "online"
                                          ? "Via Razorpay link sent to Email & WhatsApp"
                                          : "Select Cash or Online Payment"}
                                  </span>
                                </div>
                                <span className="text-base font-bold text-amber-700 dark:text-amber-300">
                                  {formatCurrency(tokenAmt)}
                                </span>
                              </div>
                              <div className="flex justify-between items-center text-sm">
                                <div>
                                  <span className="font-semibold text-foreground block">Remaining Fees</span>
                                  <span className="text-[11px] text-muted-foreground">Insight Institute Fee − Token Amount</span>
                                </div>
                                <span className="text-base font-bold text-foreground">
                                  {formatCurrency(remainingFees)}
                                </span>
                              </div>
                              <div className="rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-950/40 p-3.5 space-y-1">
                                <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
                                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                                  <span>15-Day Policy Notice</span>
                                </div>
                                <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                                  {tokenTermsNote || (
                                    <>
                                      In 15 days you have to pay remaining fees (<strong>{formatCurrency(remainingFees)}</strong>) as per the insight institute fee policy.
                                    </>
                                  )}
                                </p>
                              </div>
                            </div>
                          );
                        }

                        // if (formData.payment_type === "finance") {
                        //   return (
                        //     <div className="pt-3 mt-1 border-t border-border/50">
                        //       <FinanceLoanConfigCard
                        //         totalCourseFees={totalPayable}
                        //         selectedTenure={financeTenure}
                        //         onTenureChange={setFinanceTenure}
                        //         advanceEmiCount={financeAdvanceEmis}
                        //         onAdvanceEmiCountChange={setFinanceAdvanceEmis}
                        //         downPayment={financeDownPayment}
                        //         onDownPaymentChange={setFinanceDownPayment}
                        //         maxTenureMonths={matchedFinanceCourse?.max_emi_months || 24}
                        //         disabled={isSubmitted || isFieldLocked("payment_type")}
                        //       />
                        //     </div>
                        //   );
                        // }

                        return (
                          <div className="pt-3 mt-1 border-t border-border/50 space-y-2">
                            <div className="flex justify-between items-center">
                              <div>
                                <span className="text-sm font-semibold text-foreground block">Total Payable to Insight Institute</span>
                                <span className="text-[11px] text-muted-foreground">
                                  {formData.payment_mode === "cash"
                                    ? "Cash payment at branch office"
                                    : formData.payment_mode === "cheque"
                                      ? "Cheque payment at branch office"
                                      : formData.payment_mode === "online"
                                        ? "Full payment Razorpay link will be emailed & WhatsApp"
                                        : "Select Cash or Online Payment"}
                                </span>
                              </div>
                              <span className="text-base font-bold" style={{ color: T.primaryDark }}>
                                {formatCurrency(totalPayable)}
                              </span>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  {/* ── Pay by Yourself (ICSI) Section ── */}
                  {formData.icsi_fees_payment === "pay_yourself" && (
                    <div className="rounded-xl border border-amber-500/30 overflow-hidden bg-amber-50/30 dark:bg-amber-950/10 mt-4">
                      <div className="px-4 py-2.5 bg-amber-100/50 dark:bg-amber-900/20 border-b border-amber-500/20 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                            Pay by Yourself (Directly to ICSI)
                          </span>
                        </div>
                        {formData.category === "sc_st" && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                            SC/ST 50% Concession
                          </span>
                        )}
                      </div>
                      <div className="p-4 space-y-2.5">
                        {formData.course === "cseet" && (
                          <>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-amber-800/70 dark:text-amber-300/70">ICSI Registration Fees</span>
                              <span className="font-medium text-amber-800 dark:text-amber-300">
                                {formatCurrency(getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates))}
                              </span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-amber-800/70 dark:text-amber-300/70">ICSI Exam Fees</span>
                              <span className="font-medium text-amber-800 dark:text-amber-300">
                                {formatCurrency(getIcsiExamFees(matchedFee, feeCandidates))}
                              </span>
                            </div>
                          </>
                        )}
                        {formData.course === "cs_executive" && (
                          <>
                            {formData.qualification === "cseet_pass" && (
                              <div className="flex justify-between items-center text-sm">
                                <span className="text-amber-800/70 dark:text-amber-300/70">ICSI Reg. Fees (Via CSEET)</span>
                                <span className="font-medium text-amber-800 dark:text-amber-300">
                                  {formatCurrency(getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates))}
                                </span>
                              </div>
                            )}
                            {["graduate", "post_graduate"].includes(formData.qualification) && (
                              <div className="flex justify-between items-center text-sm">
                                <span className="text-amber-800/70 dark:text-amber-300/70">ICSI Reg. Fees (Direct Entry)</span>
                                <span className="font-medium text-amber-800 dark:text-amber-300">
                                  {formatCurrency(getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates))}
                                </span>
                              </div>
                            )}
                          </>
                        )}
                        {formData.course === "cs_professional" && (
                          <div className="flex justify-between items-center text-sm">
                            <span className="text-amber-800/70 dark:text-amber-300/70">ICSI Registration Fees</span>
                            <span className="font-medium text-amber-800 dark:text-amber-300">
                              {formatCurrency(getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates))}
                            </span>
                          </div>
                        )}
                        {formData.course !== "cseet" && (
                          <div className="flex justify-between items-center text-sm">
                            <span className="text-amber-800/70 dark:text-amber-300/70">ICSI Exam Fees (Per Module)</span>
                            <span className="font-medium text-amber-800 dark:text-amber-300">
                              {formatCurrency(getIcsiExamFees(matchedFee, feeCandidates) * (formData.course !== "cseet" && (formData.group_module === "both" || formData.group_module === "all") ? detectedModuleCount : 1))}
                            </span>
                          </div>
                        )}
                        <div className="flex items-start gap-2 pt-2 mt-1 border-t border-amber-500/20">
                          <Info className="w-3.5 h-3.5 mt-0.5 text-amber-600/70 dark:text-amber-400/70 shrink-0" />
                          <span className="text-xs text-amber-700/80 dark:text-amber-400/70">
                            These fees are to be paid directly to ICSI by you. They are not included in the Insight institute total above.
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                  </>
                  )}
                </>
              ) : (
                <div className="text-center py-6 text-sm text-muted-foreground flex flex-col items-center gap-2">
                  <CreditCard className="w-7 h-7 text-muted-foreground/40" />
                  <span className="font-medium">No fee structure found for this combination</span>
                  <span className="text-xs text-muted-foreground/60">Standard fees will apply upon submission.</span>
                </div>
              )}
            </div>
          </SectionCard>

              {/* ── Payment History in Step 2 ── */}
              {isStep2Completed && formData.payment_type !== "finance" && (
                <PaymentHistoryCard
                  paymentHistory={paymentHistory}
                  fallbackRazorpayLink={razorpayPaymentLink}
                />
              )}

              <div className="flex justify-between pt-4">
                <Button type="button" variant="outline" onClick={prevStep} className="h-12 px-8 font-semibold">
                  Back
                </Button>
                {isStep2Completed && !isPaymentRetryRequired && !paymentModeChanged ? (
                  <Button
                    type="button"
                    onClick={nextStep}
                    className="h-12 px-8 font-semibold"
                    style={{ background: T.primary, color: T.black }}
                  >
                    {formData.payment_type === "finance" ? "Next: SchoFee Loan" : "Next: Payment Proof"}
                  </Button>
                ) : (
                  <Button type="submit" disabled={loading} className="h-12 px-8 font-semibold" style={{ background: T.primary, color: T.black }}>
                    {loading ? (
                      <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Saving...</>
                    ) : isPaymentRetryRequired ? (
                      "Proceed to New Payment"
                    ) : paymentModeChanged ? (
                      formData.payment_mode === "online"
                        ? "Generate Link & Proceed"
                        : "Update Mode & Proceed"
                    ) : (
                      formData.payment_type === "finance" ? "Next: SchoFee Loan" : "Next: Payment Proof"
                    )}
                  </Button>
                )}
              </div>
            </>
          )}

          {/* ════════════════════════════════════════════════════════ */}
          {/*  STEP 4: DOCUMENTS & SUBMIT                            */}
          {/* ════════════════════════════════════════════════════════ */}
          {currentStep === 4 && (
            <>
              {isSubmitted && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 mb-6 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-emerald-100 text-emerald-700 shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div className="text-xs sm:text-sm">
                      <span className="font-bold text-emerald-900 block">
                        Admission Application #{savedAdmissionId || "Submitted"} is Submitted!
                      </span>
                      <p className="text-emerald-800">
                        Your application and documents are on file. You may review them below or switch back to the confirmation screen.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setShowSuccessScreen(true);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="font-bold text-black text-xs h-9 px-4 shrink-0 shadow-sm"
                    style={{ background: T.primary }}
                  >
                    View Success Screen
                  </Button>
                </div>
              )}
            <>
            </>
              {Object.values(existingDocs).some(Boolean) && (
                <div className="flex items-start gap-3 p-3.5 sm:p-4 rounded-xl bg-blue-50/80 border border-blue-200 text-blue-900 text-xs sm:text-sm animate-in fade-in duration-200">
                  <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">Documents on Record</p>
                    <p className="text-blue-800/90 leading-relaxed">
                      Previously uploaded documents are verified and locked to protect record integrity. If you need to update any document, please contact the admissions desk.
                    </p>
                  </div>
                </div>
              )}

              {/* ════════════════════════════════════════════════════════ */}
              {/*  DOCUMENT UPLOADS                                      */}
              {/* ════════════════════════════════════════════════════════ */}
              <SectionCard icon={FileImage} title="Document Uploads">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <FileUploadField
                    label="Signature Upload"
                    icon={PenTool}
                    file={docSignature}
                    onFileChange={(f) => handleValidatedFileSelect(setDocSignature, "doc_signature", f)}
                    existingUrl={existingDocs.doc_signature}
                    disabled={Boolean(existingDocs.doc_signature)}
                    error={fieldErrors.doc_signature}
                  />
                  <FileUploadField
                    label="Your Passport Size Photo Upload"
                    icon={Camera}
                    file={docPhoto}
                    onFileChange={(f) => handleValidatedFileSelect(setDocPhoto, "doc_photo", f)}
                    existingUrl={existingDocs.doc_photo}
                    disabled={Boolean(existingDocs.doc_photo)}
                    error={fieldErrors.doc_photo}
                  />
                  <FileUploadField
                    label="Aadhar Card"
                    icon={CreditCard}
                    file={docIdCard}
                    onFileChange={(f) => handleValidatedFileSelect(setDocIdCard, "doc_id_card", f)}
                    existingUrl={existingDocs.doc_id_card}
                    disabled={Boolean(existingDocs.doc_id_card)}
                    error={fieldErrors.doc_id_card}
                  />
                  <FileUploadField
                    label="PAN Card"
                    icon={CreditCard}
                    file={docPanCard}
                    onFileChange={(f) => handleValidatedFileSelect(setDocPanCard, "doc_pan_card", f)}
                    existingUrl={existingDocs.doc_pan_card}
                    disabled={Boolean(existingDocs.doc_pan_card)}
                    error={fieldErrors.doc_pan_card}
                  />
                  <FileUploadField
                    label="10th Marksheet"
                    icon={Baby}
                    file={docDobCertificate}
                    onFileChange={(f) => handleValidatedFileSelect(setDocDobCertificate, "doc_dob_certificate", f)}
                    existingUrl={existingDocs.doc_dob_certificate}
                    disabled={Boolean(existingDocs.doc_dob_certificate)}
                    error={fieldErrors.doc_dob_certificate}
                  />
                  <FileUploadField
                    label="12th Receipt / Hall Ticket (if Appearing in 10+2)"
                    icon={FileCheck}
                    file={doc12thReceipt}
                    onFileChange={(f) => handleValidatedFileSelect(setDoc12thReceipt, "doc_twelfth_receipt", f)}
                    existingUrl={existingDocs.doc_twelfth_receipt}
                    disabled={Boolean(existingDocs.doc_twelfth_receipt)}
                    error={fieldErrors.doc_twelfth_receipt}
                  />
                  <FileUploadField
                    label="12th Passing Certificate / Marksheet"
                    icon={GraduationCap}
                    file={doc12thMarkSheet}
                    onFileChange={(f) => handleValidatedFileSelect(setDoc12thMarkSheet, "doc_twelfth_marksheet", f)}
                    existingUrl={existingDocs.doc_twelfth_marksheet}
                    disabled={Boolean(existingDocs.doc_twelfth_marksheet)}
                    error={fieldErrors.doc_twelfth_marksheet}
                  />
                  <FileUploadField
                    label={
                      formData.category === "sc_st"
                        ? "Category Certificate (Compulsory for SC/ST)"
                        : "Category Certificate (if belonging to SC/ST or Physically Handicapped Category)"
                    }
                    icon={BadgeCheck}
                    file={docCategoryCertificate}
                    onFileChange={(f) => handleValidatedFileSelect(setDocCategoryCertificate, "doc_category_cert", f)}
                    existingUrl={existingDocs.doc_category_cert}
                    required={formData.category === "sc_st"}
                    disabled={Boolean(existingDocs.doc_category_cert)}
                    error={fieldErrors.doc_category_cert}
                  />
                </div>
              </SectionCard>

          {/* ── Consent & Submit ── */}
          <div
            className="rounded-2xl p-4 sm:p-6"
            style={{
              background: T.card,
              border: `1px solid ${T.border}`,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <div
              className="flex items-start sm:items-center gap-3 mb-6 sm:mb-8 p-3 sm:p-4 rounded-xl"
              style={{ background: T.primaryLight, border: `1px solid ${T.primary}30` }}
            >
              <Checkbox
                id="consent"
                checked={Boolean(formData.consent)}
                onCheckedChange={(checked) => {
                  setFormData((prev) => ({ ...prev, consent: Boolean(checked) }));
                  if (fieldErrors.consent) setFieldErrors((prev) => ({ ...prev, consent: undefined }));
                }}
                className="w-5 h-5 mt-0.5 sm:mt-0 flex-shrink-0 cursor-pointer"
              />
              <label
                htmlFor="consent"
                className="text-xs sm:text-sm font-medium leading-snug cursor-pointer select-none"
                style={{ color: T.text }}
              >
                I hereby declare that all the information provided above is true and correct to the
                best of my knowledge. I agree to be contacted by the Insight institute for admission-related
                communication.
              </label>
            </div>
            <FieldError message={fieldErrors.consent} className="mb-4 -mt-4" />

            <Button
              type="submit"
              className="w-full h-12 sm:h-14 text-sm sm:text-base font-semibold text-black transition-all duration-200"
              style={{
                background: formData.consent && !loading ? T.primary : T.textMuted,
                boxShadow:
                  formData.consent && !loading ? "0 4px 14px rgba(247,169,0,0.25)" : "none",
              }}
              disabled={loading || !formData.consent}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Submitting Admission...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5 mr-2" />
                  {isSubmitted
                    ? "Update Submitted Documents"
                    : formData.payment_type === "finance"
                      ? "Complete Admission & Submit Documents"
                      : "Submit Admission Application"}
                </>
              )}
            </Button>
          </div>
              <div className="flex justify-start -mt-2 mb-6 px-4">
                 <Button type="button" variant="outline" onClick={prevStep} className="h-12 px-8 font-semibold">
                  {formData.payment_type === "finance" ? "Back to SchoFee Loan" : "Back to Payment Proof"}
                </Button>
              </div>
            </>
          )}

          {/* ════════════════════════════════════════════════════════ */}
          {/*  STEP 3: PAYMENT PROOF (OR REDIRECT TO SCHOFEE PAGE)   */}
          {/* ════════════════════════════════════════════════════════ */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in duration-300">
              {formData.payment_type === "finance" ? (
                <SectionCard icon={CreditCard} title="SchoFee Education Loan Portal">
                  <div className="text-center py-8 space-y-4">
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      {financeApplication && !financeApplication.is_completed && financeApplication.next_action
                        ? financeApplication.next_action
                        : financeApplication?.is_completed
                          ? "Your SchoFee Education Loan application is complete."
                          : "Your Installment / Finance application continues on our dedicated SchoFee Education Loan page."}
                    </p>
                    {financeApplication?.resume_step && (
                      <div className="flex items-center justify-center gap-2">
                        <Badge variant="outline" className="font-mono text-xs">
                          Step: {financeApplication.resume_step}
                        </Badge>
                        {financeApplication.status && (
                          <Badge variant="secondary" className="text-xs">
                            {financeApplication.status}
                          </Badge>
                        )}
                      </div>
                    )}
                    <div className="flex items-center justify-center gap-3">
                      <Button type="button" variant="outline" onClick={prevStep}>
                        Back to Course Info
                      </Button>
                      <Button
                        type="button"
                        onClick={() => openSchoFeeLoanPage(String(savedAdmissionId || admissionId || ""))}
                        className="font-semibold text-black"
                        style={{ background: T.primary }}
                      >
                        {financeApplication && !financeApplication.is_completed
                          ? "Resume SchoFee Loan"
                          : "Open SchoFee Loan Page"}
                      </Button>
                    </div>
                  </div>
                </SectionCard>
              ) : (
                <>
              {/* ── Confirmation Summary Header Card ── */}
              <div
                className="rounded-3xl p-6 sm:p-10 text-center relative overflow-hidden"
                style={{ background: T.card, border: `1px solid ${T.border}`, boxShadow: "0 10px 40px rgba(0,33,71,0.08)" }}
              >
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
                  style={{
                    background: `linear-gradient(135deg, ${T.success}15 0%, ${T.success}25 100%)`,
                  }}
                >
                  <CreditCard className="w-10 h-10" style={{ color: T.primaryDark }} />
                </div>

                <h2
                  className="text-2xl sm:text-3xl font-bold mb-2"
                  style={{ color: T.black, fontFamily: T.headingFont }}
                >
                  Fee Payment & Proof Details
                </h2>
                <p className="text-sm sm:text-base mb-6" style={{ color: T.text }}>
                  Review your payment plan and record your transaction reference or receipt proof below.
                </p>

                {/* Admission Details Summary */}
                <div className="p-4 sm:p-5 rounded-2xl bg-muted/30 border border-border/60 text-xs sm:text-sm text-left max-w-lg mx-auto space-y-2">
                  <div className="flex justify-between items-center pb-2 border-b border-border/40">
                    <span className="text-muted-foreground font-medium">Admission ID</span>
                    <span className="font-mono font-bold text-foreground text-sm">#{savedAdmissionId || "Submitted"}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-border/40">
                    <span className="text-muted-foreground font-medium">Course & Attempt</span>
                    <span className="font-semibold text-foreground uppercase">
                      {formData.course?.replace(/_/g, " ")} ({formData.batch_attempt} {formData.attempt_year})
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground font-medium">Payment Plan</span>
                    <span className="font-semibold capitalize text-foreground">
                      {formData.payment_type === "token"
                        ? `Token Payment (${formData.payment_mode === "cash" ? "Cash" : formData.payment_mode === "cheque" ? "Cheque" : "Online"})`
                        : `Full Payment (${formData.payment_mode === "cash" ? "Cash" : formData.payment_mode === "cheque" ? "Cheque" : "Online"})`}
                    </span>
                  </div>
                </div>

                {/* Conditional Payment Guidance Card */}
                {(() => {
                  const instFee = getInstituteFee(matchedFee, formData.course, formData.group_module);
                  const tokenAmt = Number(matchedFee?.token_amount || 0);
                  const remFees = Math.max(0, instFee - tokenAmt);
                  let fullTotal = instFee;
                  if (formData.icsi_fees_payment === "pay_through_institute") {
                    const regFee = getIcsiRegFees(matchedFee, formData.qualification, formData.course, feeCandidates);
                    const examFee = getIcsiExamFees(matchedFee, feeCandidates) * (formData.course !== "cseet" && (formData.group_module === "both" || formData.group_module === "all") ? detectedModuleCount : 1);
                    fullTotal += regFee + examFee;
                  }

                  if (formData.payment_type === "token") {
                    const isCash = formData.payment_mode === "cash";
                    const isCheque = formData.payment_mode === "cheque";

                    return (
                      <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 text-left my-4 max-w-lg mx-auto space-y-2.5">
                        <div className="flex items-center gap-2 font-semibold text-amber-900 text-sm">
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>
                            {isCash
                              ? "Token Payment (Cash Selected)"
                              : isCheque
                                ? "Token Payment (Cheque Selected)"
                                : "Token Payment Link Sent"}
                          </span>
                        </div>
                        <p className="text-xs text-amber-800 leading-relaxed">
                          {isCash ? (
                            <>
                              Token payment of <strong>{formatCurrency(tokenAmt)}</strong> selected in <strong>Cash</strong>. Please submit cash or upload deposit receipt below.
                            </>
                          ) : isCheque ? (
                            <>
                              Token payment of <strong>{formatCurrency(tokenAmt)}</strong> selected via <strong>Cheque</strong>{formData.cheque_no ? ` (${formData.cheque_no})` : ""}. Please submit your cheque or upload cheque photo below.
                            </>
                          ) : (
                            <>
                              A secure Razorpay payment link for the token amount (<strong>{formatCurrency(tokenAmt)}</strong>) has been generated and sent to <strong>{formData.email}</strong> and WhatsApp.
                            </>
                          )}
                        </p>
                        <div className="pt-2 border-t border-amber-200 text-xs text-amber-900 font-medium space-y-1">
                          <p>
                            ⚠️ <strong>Notice Regarding Remaining Fees:</strong>{" "}
                            {tokenTermsNote || (
                              <>
                                In 15 days you have to pay remaining fees (<strong>{formatCurrency(remFees)}</strong>) as per the Insight institute fee policy.
                              </>
                            )}
                          </p>
                          <p className="text-[11px] text-amber-800/90 font-normal">
                            ℹ️ <em>This amount will be updated once your recent payment/transaction is verified and approved.</em>
                          </p>
                        </div>
                      </div>
                    );
                  }

                  if (formData.payment_type === "full_payment") {
                    const isCash = formData.payment_mode === "cash";
                    const isCheque = formData.payment_mode === "cheque";

                    return (
                      <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 p-4 text-left my-4 max-w-lg mx-auto space-y-2">
                        <div className="flex items-center gap-2 font-semibold text-emerald-900 text-sm">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            {isCash
                              ? "Full Payment (Cash Selected)"
                              : isCheque
                                ? "Full Payment (Cheque Selected)"
                                : "Full Payment Link Sent"}
                          </span>
                        </div>
                        <p className="text-xs text-emerald-800 leading-relaxed">
                          {isCash ? (
                            <>
                              Full payment of <strong>{formatCurrency(fullTotal)}</strong> selected in <strong>Cash</strong>. Please submit cash at branch office or upload deposit receipt below.
                            </>
                          ) : isCheque ? (
                            <>
                              Full payment of <strong>{formatCurrency(fullTotal)}</strong> selected via <strong>Cheque</strong>{formData.cheque_no ? ` (${formData.cheque_no})` : ""}. Please submit your cheque or upload cheque photo below.
                            </>
                          ) : (
                            <>
                              A secure payment link for <strong>{formatCurrency(fullTotal)}</strong> has been generated and sent to <strong>{formData.email}</strong> and WhatsApp. You can also upload your payment proof below.
                            </>
                          )}
                        </p>
                      </div>
                    );
                  }

                  return null;
                })()}

                {/* Active Razorpay Quick Pay Action */}
                {/* {razorpayPaymentLink && (
                  <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-400/20 to-amber-500/10 border-2 border-amber-400 max-w-lg mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-left shadow-sm">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-amber-600" />
                        Razorpay Payment Link Ready
                      </span>
                      <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                        Pay securely with UPI, Debit/Credit Card, or Netbanking.
                      </p>
                    </div>
                    <a
                      href={razorpayPaymentLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm text-black bg-amber-400 hover:bg-amber-500 shadow-md transition-all shrink-0 cursor-pointer"
                    >
                      <span>Pay Token Now</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                )} */}

                <p className="text-xs text-muted-foreground my-3 max-w-lg mx-auto leading-relaxed">
                  Prefer direct UPI or bank transfer? You can upload your payment receipt and enter the transaction reference ID below to complete your admission confirmation.
                </p>
              </div>

              {/* ── Section: Payment Mode & Generate New Online Link ── */}
              {canChangePaymentMode && (
                <SectionCard icon={Link2} title="Payment Mode & Online Payment Link">
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <div className="space-y-1.5">
                        <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                          Payment Mode
                        </Label>
                        <Select
                          value={
                            isPaymentBounced && formData.payment_mode === "cheque"
                              ? ""
                              : formData.payment_mode || "online"
                          }
                          onValueChange={(val) => handleChange("payment_mode", val)}
                          disabled={generatingPaymentLink}
                        >
                          <SelectTrigger className="h-10 sm:h-11 text-sm bg-background">
                            <SelectValue placeholder="Select Payment Mode" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="cash">Cash</SelectItem>
                            {!isPaymentBounced && <SelectItem value="cheque">Cheque</SelectItem>}
                            <SelectItem value="online">Online Payment</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {formData.payment_mode === "online" ? (
                          <Button
                            type="button"
                            disabled={generatingPaymentLink}
                            onClick={() => handleUpdatePaymentModeOrLink("online")}
                            className="h-10 sm:h-11 font-semibold text-black gap-1.5"
                            style={{ background: T.primary }}
                          >
                            {generatingPaymentLink ? (
                              <><Loader2 className="w-4 h-4 animate-spin" /> Generating Link...</>
                            ) : (
                              <><Link2 className="w-4 h-4" /> Generate New Payment Link</>
                            )}
                          </Button>
                        ) : (
                          paymentModeChanged && (
                            <Button
                              type="button"
                              disabled={generatingPaymentLink}
                              onClick={() => handleUpdatePaymentModeOrLink(formData.payment_mode)}
                              className="h-10 sm:h-11 font-semibold text-black gap-1.5"
                              style={{ background: T.primary }}
                            >
                              {generatingPaymentLink ? (
                                <><Loader2 className="w-4 h-4 animate-spin" /> Updating...</>
                              ) : (
                                "Update Payment Mode"
                              )}
                            </Button>
                          )
                        )}
                      </div>
                    </div>

                    {formData.payment_mode === "online" && razorpayPaymentLink && (
                      <div className="p-3.5 sm:p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                            <CreditCard className="w-4 h-4 text-amber-600" />
                            Active Razorpay Payment Link
                          </span>
                          <p className="text-xs text-amber-800/90 dark:text-amber-300/80 truncate mt-0.5 font-mono">
                            {razorpayPaymentLink}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 text-xs gap-1.5 bg-background"
                            onClick={() => {
                              navigator.clipboard?.writeText(razorpayPaymentLink);
                              toast.success("Payment link copied!");
                            }}
                          >
                            <Copy className="w-3.5 h-3.5" /> Copy
                          </Button>
                          <a
                            href={razorpayPaymentLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 h-9 rounded-lg font-bold text-xs text-black bg-amber-400 hover:bg-amber-500 transition-colors"
                          >
                            Pay Now <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </SectionCard>
              )}

              {/* ── Section: Payment History & Transactions ── */}
              <PaymentHistoryCard
                paymentHistory={paymentHistory}
                fallbackRazorpayLink={razorpayPaymentLink}
                alwaysRender={true}
              />

              {/* ── Payment Proof Upload & Details Card ── */}
              <SectionCard icon={Receipt} title="Upload Payment Proof & Transaction Details">
                <div className="space-y-6">
                  {/* Payment Verification & Proof Requirement Notice */}
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/90 via-indigo-50/60 to-blue-50/90 dark:from-blue-950/30 dark:via-indigo-950/20 dark:to-blue-950/30 border border-blue-200/90 dark:border-blue-800/60 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5">
                        <Info className="w-5 h-5" />
                      </div>
                      <div className="space-y-1 text-xs sm:text-sm">
                        <h4 className="font-semibold text-blue-950 dark:text-blue-100 flex items-center flex-wrap gap-2">
                          <span>Payment Proof & Verification Guidelines</span>
                          {formData.payment_mode === "online" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Auto-Approved Online
                            </span>
                          )}
                          {(formData.payment_mode === "cash" || formData.payment_mode === "cheque") && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                              <AlertCircle className="w-3 h-3 text-amber-600 dark:text-amber-400" /> Proof Required
                            </span>
                          )}
                        </h4>
                        <p className="text-blue-900/85 dark:text-blue-200/85 leading-relaxed text-xs sm:text-[13px]">
                          Uploading payment proof is <strong>only required for Cash and Cheque</strong> payments so our accounts team can verify and approve your payment. For <strong>Online / Razorpay</strong> payments, uploading proof is <strong>not required</strong> — your transaction is <strong>automatically verified and approved</strong> in real-time.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Visual Reference Guide for Transaction ID & Payment Proof */}
                  <div className="rounded-2xl border border-border/80 overflow-hidden bg-card shadow-sm">
                    <div className="px-4 py-3 bg-muted/40 border-b border-border/60 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                        <span className="text-xs sm:text-sm font-semibold text-foreground">
                          Where to find your Transaction ID / Reference Number / Cheque Numbe.
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowProofGuide((prev) => !prev)}
                          className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                        >
                          {showProofGuide ? "Hide Guide" : "Show Guide"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setIsProofGuideModalOpen(true)}
                          className="h-7 px-2.5 text-xs font-medium gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Enlarge</span>
                        </Button>
                      </div>
                    </div>
                    {showProofGuide && (
                      <div
                        className="p-3 sm:p-4 bg-muted/15 flex flex-col items-center cursor-pointer group"
                        onClick={() => setIsProofGuideModalOpen(true)}
                        title="Click to view full size"
                      >
                        <div className="relative w-full max-w-2xl overflow-hidden rounded-xl border border-border/60 bg-white shadow-sm">
                          <img
                            src={paymentProofsGuide}
                            alt="Where can I find my Transaction ID - Insight Institute of Professional Studies"
                            className="w-full h-auto object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors flex items-center justify-center pointer-events-none">
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/80 text-white text-xs font-semibold px-3 py-1.5 rounded-lg shadow-md flex items-center gap-1.5">
                              <ExternalLink className="w-3.5 h-3.5" /> Click to enlarge
                            </span>
                          </div>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-2 text-center">
                          💡 <em>Check the example above to find your UPI Ref No, Bank UTR, or Cheque number before entering it below.</em>
                        </p>
                      </div>
                    )}
                  </div>

                  {paymentProofSuccess && (
                    <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-200 animate-in fade-in duration-200">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                      <div className="text-xs sm:text-sm space-y-1">
                        <p className="font-semibold">Payment Details Saved Successfully!</p>
                        <p className="text-emerald-800/90 dark:text-emerald-300/90">
                          Your payment reference <strong>{transactionId || `#${savedAdmissionId}`}</strong> has been recorded and submitted for verification by our accounts team.
                        </p>
                      </div>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                    {/* Payment Amount */}
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                        Payment Amount Paid (₹) <span style={{ color: T.error }}>*</span>
                      </Label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-2.5 sm:top-3 text-sm font-semibold text-muted-foreground pointer-events-none">
                          ₹
                        </span>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={paymentAmount}
                          readOnly
                          disabled
                          className="h-10 sm:h-11 pl-8 text-sm font-semibold bg-muted/40 cursor-not-allowed select-none"
                          placeholder="e.g. 20000"
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Fixed payable amount ({formData.payment_type === "token" ? "Token amount" : "Full course fees"}).
                      </p>
                    </div>

                    {/* Transaction ID */}
                    <div className="space-y-1.5">
                      <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                        Transaction ID / Reference Number / Cheque Number
                      </Label>
                      <Input
                        type="text"
                        maxLength={100}
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        disabled={isFieldLocked("transaction_id")}
                        className="h-10 sm:h-11 text-sm font-mono"
                        placeholder="E.G.ZKHFTRHU3457795"
                        autoComplete="off"
                      />
                      {/* <p className="text-[11px] text-muted-foreground">
                        UPI / Bank transaction reference number.
                      </p> */}
                    </div>

                    {/* Payment Submitted Date & Time */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                        Payment Date & Time (IST)
                      </Label>
                      <Input
                        type="datetime-local"
                        value={paymentSubmittedAt ? toISTDateTimeLocal(paymentSubmittedAt) : ""}
                        onChange={(e) => setPaymentSubmittedAt(e.target.value)}
                        disabled={isFieldLocked("payment_submitted_at")}
                        className="h-10 sm:h-11 text-sm"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Date and time when payment was executed (IST). Defaults to current timestamp.
                      </p>
                    </div>

                    {/* Payment Screenshot Upload */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <FileUploadField
                        label="Payment Screenshot / Receipt Upload / Proof"
                        icon={Receipt}
                        file={paymentScreenshot}
                        onFileChange={(f) => handleValidatedFileSelect(setPaymentScreenshot, "payment_screenshot", f)}
                        existingUrl={existingPaymentScreenshot}
                        disabled={Boolean(existingPaymentScreenshot)}
                        error={fieldErrors.payment_screenshot}
                        actionRight={
                          <button
                            type="button"
                            onClick={() => setIsProofGuideModalOpen(true)}
                            className="text-xs text-amber-600 hover:text-amber-700 dark:text-amber-400 font-medium flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" /> View Sample
                          </button>
                        }
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Upload screenshot or photo of UPI payment receipt, bank transfer slip, or deposit receipt (JPG, PNG, PDF).
                      </p>
                    </div>

                    {/* Payment Note */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs sm:text-sm font-medium" style={{ color: T.text }}>
                        Payment Note <span className="text-muted-foreground font-normal">(Optional)</span>
                      </Label>
                      <Textarea
                        rows={3}
                        maxLength={500}
                        value={paymentNote}
                        onChange={(e) => setPaymentNote(e.target.value)}
                        placeholder="Optional note from student regarding payment (e.g., Paid via PhonePe from Father's account, Cheque deposited at branch, etc.)."
                        className="text-sm"
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={prevStep}
                      className="w-full sm:w-auto h-12 px-6 font-semibold"
                    >
                      Back to Course Info
                    </Button>

                    <Button
                      type="submit"
                      disabled={paymentProofSubmitting}
                      className="w-full sm:flex-1 h-12 text-sm sm:text-base font-semibold text-black transition-all"
                      style={{
                        background: T.primary,
                        boxShadow: "0 4px 14px rgba(247,169,0,0.25)",
                      }}
                    >
                      {paymentProofSubmitting ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Submitting Payment Proof...
                        </>
                      ) : (
                        <>
                          <Upload className="w-5 h-5 mr-2" />
                          {paymentProofSuccess ? "Update & Next: Documents" : "Save & Next: Documents"}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </SectionCard>
                </>
              )}
            </div>
          )}
          </form>
        )}

        {/* ── Dialog: Full Size Payment Proof Reference Guide ── */}
        <Dialog open={isProofGuideModalOpen} onOpenChange={setIsProofGuideModalOpen}>
          <DialogContent className="max-w-4xl p-4 sm:p-6 bg-white dark:bg-card border border-border rounded-2xl sm:rounded-3xl shadow-2xl">
            <DialogHeader className="pb-2">
              <DialogTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                <Receipt className="w-5 h-5 text-amber-500" />
                <span>Where to Find Your Transaction ID & Receipt Proof</span>
              </DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
                Please verify that your uploaded payment proof clearly shows the UPI Reference Number, Bank UTR, or Cheque Number.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-2 overflow-auto max-h-[75vh] rounded-xl border border-border/60 bg-muted/10 p-2 flex justify-center">
              <img
                src={paymentProofsGuide}
                alt="Payment Proof Guide - Where to find Transaction ID"
                className="w-full h-auto object-contain rounded-lg"
              />
            </div>
            <DialogFooter className="pt-2 flex justify-end">
              <Button type="button" variant="outline" onClick={() => setIsProofGuideModalOpen(false)}>
                Close Guide
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Footer ── */}
        <p className="text-center mt-6 sm:mt-8 text-xs" style={{ color: T.textMuted }}>
          Your data is secure and will only be used for admission-related communication.
        </p>
      </div>
    </div>
  );
}


