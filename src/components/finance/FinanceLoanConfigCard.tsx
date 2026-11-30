import React, { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Landmark, Zap, UserCheck, Users, ShieldAlert } from "lucide-react";

interface Props {
  totalCourseFees: number;
  selectedTenure: number;
  onTenureChange: (tenure: number) => void;
  downPayment: number;
  onDownPaymentChange: (amount: number) => void;
  borrowerType: "student" | "parent";
  onBorrowerTypeChange: (type: "student" | "parent") => void;
  hasCoApplicant: boolean;
  onHasCoApplicantChange: (hasCo: boolean) => void;
  maxTenureMonths?: number;
  disabled?: boolean;
}

export const FinanceLoanConfigCard: React.FC<Props> = ({
  totalCourseFees,
  selectedTenure,
  onTenureChange,
  downPayment,
  onDownPaymentChange,
  borrowerType,
  onBorrowerTypeChange,
  hasCoApplicant,
  onHasCoApplicantChange,
  maxTenureMonths = 24,
  disabled = false,
}) => {
  const loanPrincipal = Math.max(0, totalCourseFees - (downPayment || 0));
  
  const estimatedEMI = useMemo(() => {
    if (selectedTenure <= 0) return 0;
    return Math.round(loanPrincipal / selectedTenure);
  }, [loanPrincipal, selectedTenure]);

  const defaultTenures = [6, 9, 12, 18, 24];
  const allowableTenures = useMemo(() => {
    const list = defaultTenures.filter((m) => m <= maxTenureMonths);
    if (!list.includes(selectedTenure) && selectedTenure > 0 && selectedTenure <= maxTenureMonths) {
      list.push(selectedTenure);
      list.sort((a, b) => a - b);
    }
    return list.length > 0 ? list : [6, 9, 12];
  }, [maxTenureMonths, selectedTenure]);

  return (
    <div className="rounded-2xl border-2 border-indigo-200 dark:border-indigo-900 bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/40 dark:from-slate-900 dark:to-indigo-950/20 p-5 shadow-sm space-y-5 animate-in fade-in slide-in-from-top-2 duration-300">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-indigo-100 dark:border-indigo-900/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-foreground">SchoFee 0% Interest Education Loan</h3>
              <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] tracking-wide uppercase">
                Instant Approval
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Study now, pay in hassle-free monthly installments. Zero interest & zero hidden charges.
            </p>
          </div>
        </div>
      </div>

      {/* EMI Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-indigo-100 dark:border-indigo-900 shadow-xs">
          <span className="text-[11px] font-medium text-muted-foreground block">Total Course Fee</span>
          <span className="text-lg font-black text-foreground">₹{totalCourseFees.toLocaleString("en-IN")}</span>
        </div>

        <div className="p-3.5 rounded-xl bg-white dark:bg-slate-950 border border-indigo-100 dark:border-indigo-900 shadow-xs">
          <span className="text-[11px] font-medium text-muted-foreground block">Loan Principal</span>
          <span className="text-lg font-black text-indigo-700 dark:text-indigo-400">
            ₹{loanPrincipal.toLocaleString("en-IN")}
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-indigo-600 text-white shadow-md">
          <span className="text-[11px] font-medium text-indigo-100 block flex items-center gap-1">
            <Zap className="w-3 h-3 text-amber-300" />
            Estimated Monthly EMI
          </span>
          <span className="text-2xl font-black tracking-tight">₹{estimatedEMI.toLocaleString("en-IN")}</span>
          <span className="text-[10px] text-indigo-200 block">/ month for {selectedTenure} months</span>
        </div>
      </div>

      {/* Form Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
        {/* Tenure Selection */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">Select Loan Tenure (Months) *</Label>
          <Select
            value={String(selectedTenure)}
            onValueChange={(val) => onTenureChange(Number(val))}
            disabled={disabled}
          >
            <SelectTrigger className="h-10 text-sm bg-white dark:bg-slate-950 border-indigo-200 focus:border-indigo-500">
              <SelectValue placeholder="Choose tenure" />
            </SelectTrigger>
            <SelectContent>
              {allowableTenures.map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {m} Months ({Math.round(loanPrincipal / m).toLocaleString("en-IN")}/mo)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Down Payment Input */}
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">Optional Down Payment (₹)</Label>
          <Input
            type="number"
            min={0}
            max={Math.max(0, totalCourseFees - 1000)}
            value={downPayment || ""}
            onChange={(e) => onDownPaymentChange(Number(e.target.value) || 0)}
            placeholder="0"
            disabled={disabled}
            className="h-10 text-sm bg-white dark:bg-slate-950 font-mono border-indigo-200 focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Primary Borrower Toggle */}
      <div className="space-y-2 pt-2 border-t border-indigo-100/80 dark:border-indigo-900/40">
        <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
          Who is the Primary Borrower / Applicant?
        </Label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onBorrowerTypeChange("student")}
            className={`p-3 rounded-xl border text-left transition-all ${
              borrowerType === "student"
                ? "border-indigo-600 bg-indigo-50/90 text-indigo-950 dark:bg-indigo-950/50 dark:text-indigo-200 font-semibold shadow-xs ring-1 ring-indigo-500"
                : "border-border bg-white dark:bg-slate-950 text-muted-foreground hover:border-slate-300"
            }`}
          >
            <div className="text-xs font-bold flex items-center justify-between">
              <span>Student</span>
              {borrowerType === "student" && <span className="text-[10px] text-indigo-600">Selected</span>}
            </div>
            <div className="text-[11px] opacity-80 mt-0.5">Loan issued in student's name</div>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => onBorrowerTypeChange("parent")}
            className={`p-3 rounded-xl border text-left transition-all ${
              borrowerType === "parent"
                ? "border-indigo-600 bg-indigo-50/90 text-indigo-950 dark:bg-indigo-950/50 dark:text-indigo-200 font-semibold shadow-xs ring-1 ring-indigo-500"
                : "border-border bg-white dark:bg-slate-950 text-muted-foreground hover:border-slate-300"
            }`}
          >
            <div className="text-xs font-bold flex items-center justify-between">
              <span>Parent / Guardian</span>
              {borrowerType === "parent" && <span className="text-[10px] text-indigo-600">Selected</span>}
            </div>
            <div className="text-[11px] opacity-80 mt-0.5">Loan issued in parent's name</div>
          </button>
        </div>
      </div>

      {/* Co-Applicant Option */}
      <div className="flex items-start space-x-2 pt-2 border-t border-indigo-100/60 dark:border-indigo-900/30">
        <Checkbox
          id="co_applicant_toggle"
          checked={hasCoApplicant}
          onCheckedChange={(checked) => onHasCoApplicantChange(Boolean(checked))}
          disabled={disabled}
          className="mt-0.5"
        />
        <div className="space-y-0.5">
          <label
            htmlFor="co_applicant_toggle"
            className="text-xs font-semibold text-foreground cursor-pointer select-none flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-indigo-600" />
            Add a Co-Borrower / Co-Applicant
          </label>
          <p className="text-[11px] text-muted-foreground">
            Recommended if the primary applicant is a student without an existing credit score or steady income.
          </p>
        </div>
      </div>
    </div>
  );
};
