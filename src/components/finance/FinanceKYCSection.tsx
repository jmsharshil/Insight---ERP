import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FinanceKYCData } from "@/types/finance";
import { CreditCard, ShieldCheck, User, Users, FileText, Upload, X, AlertCircle } from "lucide-react";

interface Props {
  kycData: FinanceKYCData;
  onChange: (updates: Partial<FinanceKYCData>) => void;
  disabled?: boolean;
}

export const FinanceKYCSection: React.FC<Props> = ({ kycData, onChange, disabled = false }) => {
  const handleFileChange = (
    field:
      | "studentPanFile"
      | "studentAadhaarFile"
      | "parentPanFile"
      | "parentAadhaarFile"
      | "coApplicantPanFile"
      | "coApplicantAadhaarFile",
    file: File | null
  ) => {
    if (file && file.size > 20 * 1024 * 1024) {
      alert("File size exceeds 20 MiB limit.");
      return;
    }
    onChange({ [field]: file });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Student KYC Information */}
      <div className="rounded-2xl border-2 border-indigo-100 dark:border-indigo-900 bg-white dark:bg-slate-950 p-5 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-indigo-50 dark:border-indigo-950">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-foreground">Student KYC Details for SchoFee</h4>
            <p className="text-[11px] text-muted-foreground">
              Required by lender for education loan eligibility and CIBIL verification.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Student PAN */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Student PAN Number <span className="text-rose-500">*</span>
            </Label>
            <Input
              type="text"
              maxLength={10}
              value={kycData.studentPan}
              onChange={(e) => onChange({ studentPan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
              placeholder="e.g. ABCDE1234F"
              disabled={disabled}
              className="h-10 text-sm font-mono uppercase bg-slate-50/50 dark:bg-slate-900"
            />
            {kycData.studentPan && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(kycData.studentPan) && (
              <p className="text-[10px] text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Must be 10 characters (e.g. ABCDE1234F)
              </p>
            )}
          </div>

          {/* Student Aadhaar */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">
              Student Aadhaar Number <span className="text-rose-500">*</span>
            </Label>
            <Input
              type="text"
              maxLength={12}
              value={kycData.studentAadhaar}
              onChange={(e) => onChange({ studentAadhaar: e.target.value.replace(/\D/g, "") })}
              placeholder="12-digit Aadhaar"
              disabled={disabled}
              className="h-10 text-sm font-mono bg-slate-50/50 dark:bg-slate-900"
            />
            {kycData.studentAadhaar && kycData.studentAadhaar.length !== 12 && (
              <p className="text-[10px] text-rose-500 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Exactly 12 digits required
              </p>
            )}
          </div>

          {/* Student Gender */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-foreground">Student Gender</Label>
            <Select
              value={kycData.studentGender || "M"}
              onValueChange={(val) => onChange({ studentGender: val })}
              disabled={disabled}
            >
              <SelectTrigger className="h-10 text-sm bg-slate-50/50 dark:bg-slate-900">
                <SelectValue placeholder="Select gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="M">Male</SelectItem>
                <SelectItem value="F">Female</SelectItem>
                <SelectItem value="O">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Student KYC File Uploads (when borrowerType === "student") */}
        {kycData.borrowerType === "student" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* Student PAN File */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Student PAN Card Proof <span className="text-rose-500">*</span></span>
                {kycData.studentPanFile && (
                  <span className="text-[10px] text-emerald-600 font-bold">Selected</span>
                )}
              </Label>
              <div className="relative border-2 border-dashed border-indigo-200 dark:border-indigo-900 rounded-xl p-3 text-center bg-white dark:bg-slate-950 hover:bg-indigo-50/30 transition-all cursor-pointer">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={disabled}
                  onChange={(e) => handleFileChange("studentPanFile", e.target.files?.[0] || null)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span className="truncate max-w-[200px]">
                    {kycData.studentPanFile ? kycData.studentPanFile.name : "Upload Student PAN Card (PDF/JPG)"}
                  </span>
                </div>
              </div>
            </div>

            {/* Student Aadhaar File */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Student Aadhaar Card Proof <span className="text-rose-500">*</span></span>
                {kycData.studentAadhaarFile && (
                  <span className="text-[10px] text-emerald-600 font-bold">Selected</span>
                )}
              </Label>
              <div className="relative border-2 border-dashed border-indigo-200 dark:border-indigo-900 rounded-xl p-3 text-center bg-white dark:bg-slate-950 hover:bg-indigo-50/30 transition-all cursor-pointer">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={disabled}
                  onChange={(e) => handleFileChange("studentAadhaarFile", e.target.files?.[0] || null)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span className="truncate max-w-[200px]">
                    {kycData.studentAadhaarFile ? kycData.studentAadhaarFile.name : "Upload Student Aadhaar (PDF/JPG)"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Parent / Guardian Borrower Section (when borrowerType === "parent") */}
      {kycData.borrowerType === "parent" && (
        <div className="rounded-2xl border-2 border-indigo-200 dark:border-indigo-900 bg-gradient-to-br from-indigo-50/40 via-white to-blue-50/30 dark:from-slate-900 dark:to-indigo-950/20 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-indigo-100 dark:border-indigo-900">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">Primary Borrower: Parent / Guardian Details</h4>
              <p className="text-[11px] text-muted-foreground">
                Since the loan is in the parent's name, their KYC documentation is required.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Parent Full Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="text"
                value={kycData.parentName}
                onChange={(e) => onChange({ parentName: e.target.value })}
                placeholder="Full name as per PAN"
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Parent Mobile Number <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="tel"
                maxLength={10}
                value={kycData.parentPhone}
                onChange={(e) => onChange({ parentPhone: e.target.value.replace(/\D/g, "") })}
                placeholder="10-digit mobile"
                disabled={disabled}
                className="h-10 text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Parent Email</Label>
              <Input
                type="email"
                value={kycData.parentEmail}
                onChange={(e) => onChange({ parentEmail: e.target.value })}
                placeholder="parent@example.com"
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Parent PAN Number <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="text"
                maxLength={10}
                value={kycData.parentPan}
                onChange={(e) => onChange({ parentPan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
                placeholder="e.g. ABCDE1234F"
                disabled={disabled}
                className="h-10 text-sm font-mono uppercase"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Parent Aadhaar Number <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="text"
                maxLength={12}
                value={kycData.parentAadhaar}
                onChange={(e) => onChange({ parentAadhaar: e.target.value.replace(/\D/g, "") })}
                placeholder="12-digit Aadhaar"
                disabled={disabled}
                className="h-10 text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Parent Date of Birth</Label>
              <Input
                type="date"
                value={kycData.parentDob}
                onChange={(e) => onChange({ parentDob: e.target.value })}
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>
          </div>

          {/* Parent KYC File Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* Parent PAN File */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Parent PAN Card Proof <span className="text-rose-500">*</span></span>
                {kycData.parentPanFile && (
                  <span className="text-[10px] text-emerald-600 font-bold">Selected</span>
                )}
              </Label>
              <div className="relative border-2 border-dashed border-indigo-200 dark:border-indigo-900 rounded-xl p-3 text-center bg-white dark:bg-slate-950 hover:bg-indigo-50/30 transition-all cursor-pointer">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={disabled}
                  onChange={(e) => handleFileChange("parentPanFile", e.target.files?.[0] || null)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span className="truncate max-w-[200px]">
                    {kycData.parentPanFile ? kycData.parentPanFile.name : "Upload Parent PAN Card (PDF/JPG)"}
                  </span>
                </div>
              </div>
            </div>

            {/* Parent Aadhaar File */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Parent Aadhaar Card Proof <span className="text-rose-500">*</span></span>
                {kycData.parentAadhaarFile && (
                  <span className="text-[10px] text-emerald-600 font-bold">Selected</span>
                )}
              </Label>
              <div className="relative border-2 border-dashed border-indigo-200 dark:border-indigo-900 rounded-xl p-3 text-center bg-white dark:bg-slate-950 hover:bg-indigo-50/30 transition-all cursor-pointer">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={disabled}
                  onChange={(e) => handleFileChange("parentAadhaarFile", e.target.files?.[0] || null)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <span className="truncate max-w-[200px]">
                    {kycData.parentAadhaarFile ? kycData.parentAadhaarFile.name : "Upload Parent Aadhaar (PDF/JPG)"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Co-Applicant Section (when hasCoApplicant === true) */}
      {kycData.hasCoApplicant && (
        <div className="rounded-2xl border-2 border-amber-200 dark:border-amber-900 bg-amber-50/30 dark:bg-slate-950 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-amber-100 dark:border-amber-900">
            <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">Co-Borrower / Co-Applicant Details</h4>
              <p className="text-[11px] text-muted-foreground">
                Co-applicant details will be submitted to SchoFee for co-signing the loan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Co-Applicant Full Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="text"
                value={kycData.coApplicantName}
                onChange={(e) => onChange({ coApplicantName: e.target.value })}
                placeholder="Full Name as per PAN"
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Co-Applicant Mobile <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="tel"
                maxLength={10}
                value={kycData.coApplicantPhone}
                onChange={(e) => onChange({ coApplicantPhone: e.target.value.replace(/\D/g, "") })}
                placeholder="10-digit mobile"
                disabled={disabled}
                className="h-10 text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Co-Applicant Email <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="email"
                value={kycData.coApplicantEmail}
                onChange={(e) => onChange({ coApplicantEmail: e.target.value })}
                placeholder="coapplicant@example.com"
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Co-Applicant PAN <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="text"
                maxLength={10}
                value={kycData.coApplicantPan}
                onChange={(e) => onChange({ coApplicantPan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
                placeholder="e.g. ABCDE1234F"
                disabled={disabled}
                className="h-10 text-sm font-mono uppercase"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">
                Co-Applicant Aadhaar <span className="text-rose-500">*</span>
              </Label>
              <Input
                type="text"
                maxLength={12}
                value={kycData.coApplicantAadhaar}
                onChange={(e) => onChange({ coApplicantAadhaar: e.target.value.replace(/\D/g, "") })}
                placeholder="12-digit Aadhaar"
                disabled={disabled}
                className="h-10 text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Co-Applicant DOB</Label>
              <Input
                type="date"
                value={kycData.coApplicantDob}
                onChange={(e) => onChange({ coApplicantDob: e.target.value })}
                disabled={disabled}
                className="h-10 text-sm"
              />
            </div>
          </div>

          {/* Co-Applicant Files */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Co-Applicant PAN File <span className="text-rose-500">*</span></span>
                {kycData.coApplicantPanFile && (
                  <span className="text-[10px] text-emerald-600 font-bold">Selected</span>
                )}
              </Label>
              <div className="relative border-2 border-dashed border-amber-300 dark:border-amber-900 rounded-xl p-3 text-center bg-white dark:bg-slate-950 hover:bg-amber-50/30 transition-all cursor-pointer">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={disabled}
                  onChange={(e) => handleFileChange("coApplicantPanFile", e.target.files?.[0] || null)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <CreditCard className="w-4 h-4 text-amber-600" />
                  <span className="truncate max-w-[200px]">
                    {kycData.coApplicantPanFile ? kycData.coApplicantPanFile.name : "Upload Co-Applicant PAN Card"}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Co-Applicant Aadhaar File <span className="text-rose-500">*</span></span>
                {kycData.coApplicantAadhaarFile && (
                  <span className="text-[10px] text-emerald-600 font-bold">Selected</span>
                )}
              </Label>
              <div className="relative border-2 border-dashed border-amber-300 dark:border-amber-900 rounded-xl p-3 text-center bg-white dark:bg-slate-950 hover:bg-amber-50/30 transition-all cursor-pointer">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  disabled={disabled}
                  onChange={(e) => handleFileChange("coApplicantAadhaarFile", e.target.files?.[0] || null)}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <FileText className="w-4 h-4 text-amber-600" />
                  <span className="truncate max-w-[200px]">
                    {kycData.coApplicantAadhaarFile ? kycData.coApplicantAadhaarFile.name : "Upload Co-Applicant Aadhaar"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
