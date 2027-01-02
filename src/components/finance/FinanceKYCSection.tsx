import React from "react";
import { ShieldCheck, Upload, UserCheck, CheckCircle2, X, Info, ExternalLink } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  type FieldErrors,
  sanitizePan,
  sanitizeAadhaar,
  sanitizePhone,
} from "@/utils/formValidation";
import type { FinanceKYCData } from "@/types/finance";

interface ExistingKYCDocUrls {
  studentAadhaar?: string | null;
  studentPhoto?: string | null;
  applicantPan?: string | null;
  applicantAadhaar?: string | null;
  applicantPhoto?: string | null;
}

interface FinanceKYCSectionProps {
  kycData: FinanceKYCData;
  onChange: (updates: Partial<FinanceKYCData>) => void;
  disabled?: boolean;
  existingStudentAadhaar?: boolean;
  existingDocUrls?: ExistingKYCDocUrls;
  fieldErrors?: FieldErrors<string>;
  onClearError?: (field: string) => void;
}

interface DocPickerProps {
  label: string;
  required?: boolean;
  file: File | null;
  onFileChange: (f: File | null) => void;
  disabled?: boolean;
  hasFallback?: boolean;
  existingUrl?: string | null;
  error?: string;
}

const DocPicker: React.FC<DocPickerProps> = ({
  label,
  required,
  file,
  onFileChange,
  disabled,
  hasFallback,
  existingUrl,
  error,
}) => (
  <div className="space-y-1.5">
    <Label className="text-xs font-medium text-foreground">
      {label} {required && <span className="text-destructive">*</span>}
    </Label>
    {file ? (
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs">
        <span className="flex items-center gap-1.5 truncate text-emerald-800 dark:text-emerald-200 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="truncate">{file.name}</span>
        </span>
        {!disabled && (
          <button
            type="button"
            onClick={() => onFileChange(null)}
            className="text-muted-foreground hover:text-destructive shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    ) : existingUrl ? (
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs">
        <span className="flex items-center gap-1.5 truncate text-emerald-800 dark:text-emerald-200 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="truncate">Uploaded in SchoFee</span>
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={existingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
          >
            View <ExternalLink className="w-3 h-3" />
          </a>
          {!disabled && (
            <label className="text-muted-foreground hover:text-foreground cursor-pointer underline">
              Replace
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="sr-only"
                onChange={(e) => {
                  const picked = e.target.files?.[0] || null;
                  onFileChange(picked);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      </div>
    ) : (
      <label
        className={errorInputClass(
          Boolean(error),
          `flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed text-xs transition-colors ${
            disabled
              ? "opacity-50 cursor-not-allowed bg-muted/30 border-border"
              : "cursor-pointer hover:border-primary hover:bg-primary/5 border-border bg-background"
          }`
        )}
      >
        <Upload className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span className="text-muted-foreground truncate">
          {hasFallback ? "Already attached (click to replace)" : "Upload JPG, PNG, or PDF"}
        </span>
        <input
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          disabled={disabled}
          className="sr-only"
          onChange={(e) => {
            const picked = e.target.files?.[0] || null;
            onFileChange(picked);
            e.target.value = "";
          }}
        />
      </label>
    )}
    <FieldError message={error} />
  </div>
);

export const FinanceKYCSection: React.FC<FinanceKYCSectionProps> = ({
  kycData,
  onChange,
  disabled = false,
  existingStudentAadhaar = false,
  existingDocUrls,
  fieldErrors,
  onClearError,
}) => {
  const err = (field: string) => fieldErrors?.[field];
  const updateField = (field: string, updates: Partial<FinanceKYCData>) => {
    onChange(updates);
    onClearError?.(field);
  };

  return (
    <div className="space-y-6">
      {/* ─── Student KYC Details ─────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 pb-2 border-b border-border/60">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-foreground">Student KYC Details for SchoFee</h4>
            <p className="text-xs text-muted-foreground">
              Required by lender for student onboarding, eligibility, and CIBIL verification.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Student Aadhaar Number <span className="text-destructive">*</span>
            </Label>
            <Input
              value={kycData.studentAadhaar}
              disabled={disabled}
              maxLength={12}
              inputMode="numeric"
              onChange={(e) => updateField("studentAadhaar", { studentAadhaar: sanitizeAadhaar(e.target.value) })}
              placeholder={disabled ? "Verified in SchoFee" : "12-digit Aadhaar"}
              className={errorInputClass(Boolean(err("studentAadhaar")), "h-10 text-xs sm:text-sm font-mono")}
            />
            <FieldError message={err("studentAadhaar")} />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Student Gender *</Label>
            <Select
              value={kycData.studentGender}
              onValueChange={(val: "M" | "F" | "O") => onChange({ studentGender: val })}
              disabled={disabled}
            >
              <SelectTrigger className="h-10 text-xs sm:text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="M">Male</SelectItem>
                <SelectItem value="F">Female</SelectItem>
                <SelectItem value="O">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DocPicker
            label="Student Aadhaar Document"
            required
            file={kycData.studentAadhaarFile}
            onFileChange={(f) => updateField("studentAadhaarFile", { studentAadhaarFile: f })}
            disabled={disabled}
            hasFallback={existingStudentAadhaar}
            existingUrl={existingDocUrls?.studentAadhaar}
            error={err("studentAadhaarFile")}
          />
          <DocPicker
            label="Student Photo (Optional)"
            file={kycData.studentPhotoFile}
            onFileChange={(f) => onChange({ studentPhotoFile: f })}
            disabled={disabled}
            existingUrl={existingDocUrls?.studentPhoto}
          />
        </div>
      </div>

      {/* ─── Primary Loan Applicant (Parent / Guardian Mandatory) ── */}
      <div className="space-y-4 pt-2 border-t border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-primary shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-foreground">Primary Loan Applicant (Parent / Guardian)</h4>
              <p className="text-xs text-muted-foreground">
                Parent / Guardian is required as the primary loan applicant. Enter their KYC details and upload their PAN &amp; Aadhaar.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-lg border border-primary bg-primary/10 text-primary text-xs font-semibold shrink-0 self-start sm:self-auto">
            Parent / Guardian (Required)
          </span>
        </div>

        <div className="space-y-4 bg-muted/20 p-4 rounded-xl border border-border/50">
          <div className="flex items-start gap-2 rounded-lg border border-amber-300/70 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>
              <strong>Important:</strong>Please enter the applicant&apos;s full name exactly as printed on their <strong>PAN card</strong>.
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Applicant Full Name *</Label>
              <Input
                value={kycData.applicantName}
                disabled={disabled}
                maxLength={120}
                onChange={(e) => updateField("applicantName", { applicantName: e.target.value })}
                placeholder="Name as per PAN card"
                className={errorInputClass(Boolean(err("applicantName")), "h-10 text-xs sm:text-sm")}
              />
              <p className="text-[11px] text-muted-foreground">Must match the name on PAN card.</p>
              <FieldError message={err("applicantName")} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Applicant Mobile *</Label>
              <Input
                value={kycData.applicantPhone}
                disabled={disabled}
                type="tel"
                inputMode="numeric"
                maxLength={10}
                onChange={(e) => updateField("applicantPhone", { applicantPhone: sanitizePhone(e.target.value) })}
                placeholder="10-digit mobile"
                className={errorInputClass(Boolean(err("applicantPhone")), "h-10 text-xs sm:text-sm font-mono")}
              />
              <FieldError message={err("applicantPhone")} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Applicant Email</Label>
              <Input
                type="email"
                value={kycData.applicantEmail}
                disabled={disabled}
                maxLength={150}
                onChange={(e) => updateField("applicantEmail", { applicantEmail: e.target.value })}
                placeholder="parent@example.com"
                className={errorInputClass(Boolean(err("applicantEmail")), "h-10 text-xs sm:text-sm")}
              />
              <FieldError message={err("applicantEmail")} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Applicant PAN *</Label>
              <Input
                value={kycData.applicantPan}
                disabled={disabled}
                maxLength={10}
                onChange={(e) => updateField("applicantPan", { applicantPan: sanitizePan(e.target.value) })}
                placeholder="ABCDE1234F"
                className={errorInputClass(Boolean(err("applicantPan")), "h-10 text-xs sm:text-sm font-mono uppercase")}
              />
              <FieldError message={err("applicantPan")} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Applicant Aadhaar *</Label>
              <Input
                value={kycData.applicantAadhaar}
                disabled={disabled}
                maxLength={12}
                inputMode="numeric"
                onChange={(e) => updateField("applicantAadhaar", { applicantAadhaar: sanitizeAadhaar(e.target.value) })}
                placeholder={disabled ? "Verified in SchoFee" : "12-digit Aadhaar"}
                className={errorInputClass(Boolean(err("applicantAadhaar")), "h-10 text-xs sm:text-sm font-mono")}
              />
              <FieldError message={err("applicantAadhaar")} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Date of Birth</Label>
              <Input
                type="date"
                value={kycData.applicantDob}
                disabled={disabled}
                onChange={(e) => onChange({ applicantDob: e.target.value })}
                className="h-10 text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <DocPicker
              label="Applicant PAN Document"
              required
              file={kycData.applicantPanFile}
              onFileChange={(f) => updateField("applicantPanFile", { applicantPanFile: f })}
              disabled={disabled}
              existingUrl={existingDocUrls?.applicantPan}
              error={err("applicantPanFile")}
            />
            <DocPicker
              label="Applicant Aadhaar Document"
              required
              file={kycData.applicantAadhaarFile}
              onFileChange={(f) => updateField("applicantAadhaarFile", { applicantAadhaarFile: f })}
              disabled={disabled}
              existingUrl={existingDocUrls?.applicantAadhaar}
              error={err("applicantAadhaarFile")}
            />
            <DocPicker
              label="Applicant Photo (Optional)"
              file={kycData.applicantPhotoFile}
              onFileChange={(f) => onChange({ applicantPhotoFile: f })}
              disabled={disabled}
              existingUrl={existingDocUrls?.applicantPhoto}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
