import React from "react";
import { ShieldCheck, Upload, UserCheck, Users, CheckCircle2, X } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FinanceKYCData } from "@/types/finance";

interface FinanceKYCSectionProps {
  kycData: FinanceKYCData;
  onChange: (updates: Partial<FinanceKYCData>) => void;
  disabled?: boolean;
  existingStudentAadhaar?: boolean;
  existingStudentPan?: boolean;
}

interface DocPickerProps {
  label: string;
  required?: boolean;
  file: File | null;
  onFileChange: (f: File | null) => void;
  disabled?: boolean;
  hasFallback?: boolean;
}

const DocPicker: React.FC<DocPickerProps> = ({
  label,
  required,
  file,
  onFileChange,
  disabled,
  hasFallback,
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
    ) : (
      <label
        className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed text-xs transition-colors ${
          disabled
            ? "opacity-50 cursor-not-allowed bg-muted/30 border-border"
            : "cursor-pointer hover:border-primary hover:bg-primary/5 border-border bg-background"
        }`}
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
  </div>
);

export const FinanceKYCSection: React.FC<FinanceKYCSectionProps> = ({
  kycData,
  onChange,
  disabled = false,
  existingStudentAadhaar = false,
  existingStudentPan = false,
}) => {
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

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Student PAN Number <span className="text-destructive">*</span>
            </Label>
            <Input
              value={kycData.studentPan}
              disabled={disabled}
              maxLength={10}
              onChange={(e) => onChange({ studentPan: e.target.value.toUpperCase() })}
              placeholder="ABCDE1234F"
              className="h-10 text-xs sm:text-sm font-mono uppercase"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">
              Student Aadhaar Number <span className="text-destructive">*</span>
            </Label>
            <Input
              value={kycData.studentAadhaar}
              disabled={disabled}
              maxLength={12}
              onChange={(e) => onChange({ studentAadhaar: e.target.value.replace(/\D/g, "") })}
              placeholder="12-digit Aadhaar"
              className="h-10 text-xs sm:text-sm font-mono"
            />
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
            onFileChange={(f) => onChange({ studentAadhaarFile: f })}
            disabled={disabled}
            hasFallback={existingStudentAadhaar}
          />
          <DocPicker
            label="Student Photo (Optional)"
            file={kycData.studentPhotoFile}
            onFileChange={(f) => onChange({ studentPhotoFile: f })}
            disabled={disabled}
          />
        </div>
      </div>

      {/* ─── Primary Applicant Selection ─────────────────────── */}
      <div className="space-y-4 pt-2 border-t border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-primary shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-foreground">Primary Loan Applicant</h4>
              <p className="text-xs text-muted-foreground">
                Choose whether the loan is in the student&apos;s name or parent/guardian&apos;s name.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 shrink-0">
            {(["student", "parent"] as const).map((type) => (
              <button
                key={type}
                type="button"
                disabled={disabled}
                onClick={() => onChange({ applicantType: type })}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                  kycData.applicantType === type
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-muted/40"
                }`}
              >
                {type === "student" ? "Student" : "Parent / Guardian"}
              </button>
            ))}
          </div>
        </div>

        {kycData.applicantType === "student" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-muted/20 p-3.5 rounded-xl border border-border/50">
            <DocPicker
              label="Applicant PAN Document (Student)"
              required
              file={kycData.applicantPanFile}
              onFileChange={(f) => onChange({ applicantPanFile: f })}
              disabled={disabled}
              hasFallback={existingStudentPan}
            />
            <DocPicker
              label="Applicant Aadhaar Document (Student)"
              required
              file={kycData.applicantAadhaarFile || kycData.studentAadhaarFile}
              onFileChange={(f) => onChange({ applicantAadhaarFile: f })}
              disabled={disabled}
              hasFallback={existingStudentAadhaar}
            />
          </div>
        ) : (
          <div className="space-y-4 bg-muted/20 p-4 rounded-xl border border-border/50">
            <p className="text-xs text-muted-foreground">
              Since the loan is in the parent&apos;s name, enter their KYC details and upload their PAN &amp; Aadhaar.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Applicant Full Name *</Label>
                <Input
                  value={kycData.applicantName}
                  disabled={disabled}
                  onChange={(e) => onChange({ applicantName: e.target.value })}
                  placeholder="Parent full name"
                  className="h-10 text-xs sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Applicant Mobile *</Label>
                <Input
                  value={kycData.applicantPhone}
                  disabled={disabled}
                  maxLength={10}
                  onChange={(e) => onChange({ applicantPhone: e.target.value.replace(/\D/g, "") })}
                  placeholder="10-digit mobile"
                  className="h-10 text-xs sm:text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Applicant Email</Label>
                <Input
                  type="email"
                  value={kycData.applicantEmail}
                  disabled={disabled}
                  onChange={(e) => onChange({ applicantEmail: e.target.value })}
                  placeholder="parent@example.com"
                  className="h-10 text-xs sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Applicant PAN *</Label>
                <Input
                  value={kycData.applicantPan}
                  disabled={disabled}
                  maxLength={10}
                  onChange={(e) => onChange({ applicantPan: e.target.value.toUpperCase() })}
                  placeholder="ABCDE1234F"
                  className="h-10 text-xs sm:text-sm font-mono uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Applicant Aadhaar *</Label>
                <Input
                  value={kycData.applicantAadhaar}
                  disabled={disabled}
                  maxLength={12}
                  onChange={(e) => onChange({ applicantAadhaar: e.target.value.replace(/\D/g, "") })}
                  placeholder="12-digit Aadhaar"
                  className="h-10 text-xs sm:text-sm font-mono"
                />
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
                onFileChange={(f) => onChange({ applicantPanFile: f })}
                disabled={disabled}
              />
              <DocPicker
                label="Applicant Aadhaar Document"
                required
                file={kycData.applicantAadhaarFile}
                onFileChange={(f) => onChange({ applicantAadhaarFile: f })}
                disabled={disabled}
              />
              <DocPicker
                label="Applicant Photo (Optional)"
                file={kycData.applicantPhotoFile}
                onFileChange={(f) => onChange({ applicantPhotoFile: f })}
                disabled={disabled}
              />
            </div>
          </div>
        )}
      </div>

      {/* ─── Optional Co-Applicant ───────────────────────────── */}
      <div className="space-y-4 pt-2 border-t border-border/60">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-foreground">Add Co-Applicant (Optional)</h4>
              <p className="text-xs text-muted-foreground">
                Include a parent/guardian as co-applicant to strengthen loan eligibility.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={kycData.includeCoApplicant}
            disabled={disabled}
            onChange={(e) => onChange({ includeCoApplicant: e.target.checked })}
            className="h-4 w-4 rounded border-border text-primary cursor-pointer"
          />
        </div>

        {kycData.includeCoApplicant && (
          <div className="space-y-4 bg-muted/20 p-4 rounded-xl border border-border/50">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Co-Applicant Full Name *</Label>
                <Input
                  value={kycData.coApplicantName}
                  disabled={disabled}
                  onChange={(e) => onChange({ coApplicantName: e.target.value })}
                  placeholder="Full name"
                  className="h-10 text-xs sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Co-Applicant Mobile *</Label>
                <Input
                  value={kycData.coApplicantPhone}
                  disabled={disabled}
                  maxLength={10}
                  onChange={(e) => onChange({ coApplicantPhone: e.target.value.replace(/\D/g, "") })}
                  placeholder="10-digit mobile"
                  className="h-10 text-xs sm:text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Co-Applicant Email</Label>
                <Input
                  type="email"
                  value={kycData.coApplicantEmail}
                  disabled={disabled}
                  onChange={(e) => onChange({ coApplicantEmail: e.target.value })}
                  placeholder="email@example.com"
                  className="h-10 text-xs sm:text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Co-Applicant PAN *</Label>
                <Input
                  value={kycData.coApplicantPan}
                  disabled={disabled}
                  maxLength={10}
                  onChange={(e) => onChange({ coApplicantPan: e.target.value.toUpperCase() })}
                  placeholder="ABCDE1234F"
                  className="h-10 text-xs sm:text-sm font-mono uppercase"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Co-Applicant Aadhaar *</Label>
                <Input
                  value={kycData.coApplicantAadhaar}
                  disabled={disabled}
                  maxLength={12}
                  onChange={(e) => onChange({ coApplicantAadhaar: e.target.value.replace(/\D/g, "") })}
                  placeholder="12-digit Aadhaar"
                  className="h-10 text-xs sm:text-sm font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Date of Birth</Label>
                <Input
                  type="date"
                  value={kycData.coApplicantDob}
                  disabled={disabled}
                  onChange={(e) => onChange({ coApplicantDob: e.target.value })}
                  className="h-10 text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <DocPicker
                label="Co-Applicant PAN Document"
                required
                file={kycData.coApplicantPanFile}
                onFileChange={(f) => onChange({ coApplicantPanFile: f })}
                disabled={disabled}
              />
              <DocPicker
                label="Co-Applicant Aadhaar Document"
                required
                file={kycData.coApplicantAadhaarFile}
                onFileChange={(f) => onChange({ coApplicantAadhaarFile: f })}
                disabled={disabled}
              />
              <DocPicker
                label="Co-Applicant Photo (Optional)"
                file={kycData.coApplicantPhotoFile}
                onFileChange={(f) => onChange({ coApplicantPhotoFile: f })}
                disabled={disabled}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
