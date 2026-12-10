import React, { useMemo } from "react";
import { Landmark, Info } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FinanceLoanConfigCardProps {
  totalCourseFees: number;
  selectedTenure: number;
  onTenureChange: (months: number) => void;
  advanceEmiCount: number;
  onAdvanceEmiCountChange: (count: number) => void;
  downPayment: number;
  onDownPaymentChange: (amount: number) => void;
  maxTenureMonths?: number;
  disabled?: boolean;
}

const DEFAULT_TENURES = [3, 6, 9, 12, 18, 24];

export const FinanceLoanConfigCard: React.FC<FinanceLoanConfigCardProps> = ({
  totalCourseFees,
  selectedTenure,
  onTenureChange,
  advanceEmiCount,
  onAdvanceEmiCountChange,
  downPayment,
  onDownPaymentChange,
  maxTenureMonths = 24,
  disabled = false,
}) => {
  const tenureOptions = useMemo(() => {
    const filtered = DEFAULT_TENURES.filter((m) => m <= maxTenureMonths);
    return filtered.length > 0 ? filtered : [Math.min(12, maxTenureMonths)];
  }, [maxTenureMonths]);

  const loanPrincipal = Math.max(0, totalCourseFees - (downPayment || 0));
  const effectiveEmis = Math.max(1, (selectedTenure || 12) - (advanceEmiCount || 0));
  const estimatedEmi = Math.round(loanPrincipal / Math.max(1, selectedTenure || 12));

  return (
    <div className="rounded-2xl border-2 border-indigo-200/80 dark:border-indigo-900 bg-gradient-to-br from-indigo-50/70 via-background to-blue-50/40 dark:from-indigo-950/30 dark:to-blue-950/20 p-4 sm:p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground">
              SchoFee 0% Interest Education Loan
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Configure your EMI plan. Full verification, credit &amp; bank assessment follows in Step 3.
            </p>
          </div>
        </div>
      </div>

      {/* Loan Summary Metrics */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-xl border border-border/60 bg-card/80 p-2.5 sm:p-3">
          <span className="text-[11px] font-medium text-muted-foreground block">
            Loan Principal
          </span>
          <span className="text-sm sm:text-base font-bold text-foreground">
            ₹{loanPrincipal.toLocaleString("en-IN")}
          </span>
        </div>
        <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 p-2.5 sm:p-3">
          <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 block">
            Est. Monthly EMI
          </span>
          <span className="text-sm sm:text-base font-extrabold text-indigo-700 dark:text-indigo-300">
            ₹{estimatedEmi.toLocaleString("en-IN")}/mo
          </span>
        </div>
        <div className="rounded-xl border border-border/60 bg-card/80 p-2.5 sm:p-3">
          <span className="text-[11px] font-medium text-muted-foreground block">
            Remaining EMIs
          </span>
          <span className="text-sm sm:text-base font-bold text-foreground">
            {effectiveEmis} mos
          </span>
        </div>
      </div>

      {/* Form Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            Loan Tenure (Months) *
          </Label>
          <Select
            value={String(selectedTenure)}
            onValueChange={(val) => onTenureChange?.(Number(val))}
            disabled={disabled}
          >
            <SelectTrigger className="h-10 text-xs sm:text-sm bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tenureOptions.map((m) => (
                <SelectItem key={m} value={String(m)}>
                  {m} Months (₹{Math.round(loanPrincipal / m).toLocaleString("en-IN")}/mo)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            Down Payment (₹)
          </Label>
          <Input
            type="number"
            min="0"
            max={Math.max(0, totalCourseFees)}
            value={downPayment || ""}
            disabled={disabled}
            onChange={(e) => {
              const val = Math.max(0, Math.min(totalCourseFees, Number(e.target.value) || 0));
              onDownPaymentChange?.(val);
            }}
            placeholder="0"
            className="h-10 text-xs sm:text-sm bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            Advance EMIs
          </Label>
          <Input
            type="number"
            min="0"
            max={Math.max(0, selectedTenure - 1)}
            value={advanceEmiCount || ""}
            disabled={disabled}
            onChange={(e) => {
              const val = Math.max(0, Math.min(selectedTenure - 1, Number(e.target.value) || 0));
              onAdvanceEmiCountChange?.(val);
            }}
            placeholder="0"
            className="h-10 text-xs sm:text-sm bg-background"
          />
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl bg-muted/40 border border-border/50 p-2.5 text-[11px] text-muted-foreground">
        <Info className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
        <span>
          Enrollment activates automatically once your selected NBFC offer is submitted and confirmed via SchoFee.
        </span>
      </div>
    </div>
  );
};
