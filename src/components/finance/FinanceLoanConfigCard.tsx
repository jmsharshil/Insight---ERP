import React, { useMemo } from "react";
import { Landmark, Info, CheckCircle2 } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SchoFeeMonthPlan } from "@/types/finance";

interface FinanceLoanConfigCardProps {
  totalCourseFees: number;
  selectedTenure: number;
  onTenureChange: (months: number) => void;
  advanceEmiCount: number;
  onAdvanceEmiCountChange: (count: number) => void;
  downPayment: number;
  onDownPaymentChange: (amount: number) => void;
  discountAmount?: number;
  onDiscountAmountChange?: (amount: number) => void;
  maxTenureMonths?: number;
  schofeeMonthPlans?: SchoFeeMonthPlan[];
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
  discountAmount = 0,
  onDiscountAmountChange,
  maxTenureMonths = 24,
  schofeeMonthPlans = [],
  disabled = false,
}) => {
  const activeMonthPlans = useMemo(() => {
    return (schofeeMonthPlans || [])
      .filter((p) => p && Number(p.months) > 0 && p.is_active !== false)
      .sort((a, b) => Number(a.months) - Number(b.months));
  }, [schofeeMonthPlans]);

  const tenureOptions = useMemo(() => {
    if (activeMonthPlans.length > 0) {
      return activeMonthPlans.map((p) => Number(p.months));
    }
    const filtered = DEFAULT_TENURES.filter((m) => m <= maxTenureMonths);
    return filtered.length > 0 ? filtered : [Math.min(12, maxTenureMonths)];
  }, [activeMonthPlans, maxTenureMonths]);

  const activeTenure = useMemo(() => {
    if (tenureOptions.includes(Number(selectedTenure))) return Number(selectedTenure);
    return tenureOptions[0] || 12;
  }, [tenureOptions, selectedTenure]);

  const matchedPlan = useMemo(
    () => activeMonthPlans.find((p) => Number(p.months) === activeTenure) || null,
    [activeMonthPlans, activeTenure]
  );

  const effectiveTotalFees = matchedPlan?.schofee_total_amount != null
    ? Number(matchedPlan.schofee_total_amount)
    : totalCourseFees;
  const totalDeductions = (downPayment || 0) + (discountAmount || 0);
  const loanPrincipal = Math.max(0, effectiveTotalFees - totalDeductions);
  const effectiveEmis = Math.max(1, activeTenure - (advanceEmiCount || 0));
  const estimatedEmi = matchedPlan?.schofee_per_installment_amount != null && totalDeductions <= 0
    ? Number(matchedPlan.schofee_per_installment_amount)
    : Number((loanPrincipal / Math.max(1, activeTenure)).toFixed(2));

  return (
    <div className="rounded-2xl border-2 border-indigo-200/80 dark:border-indigo-900 bg-gradient-to-br from-indigo-50/70 via-background to-blue-50/40 dark:from-indigo-950/30 dark:to-blue-950/20 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/60 flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-foreground">
              SchoFee 0% Interest Education Loan
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Configure your EMI plan. Full verification, credit &amp; bank assessment follows below.
            </p>
          </div>
        </div>
        {matchedPlan && (
          <Badge
            variant="outline"
            className={
              matchedPlan.schofee_course_id || matchedPlan.is_synced
                ? "text-[10px] border-emerald-200 bg-emerald-50 text-emerald-700"
                : "text-[10px] border-indigo-200 bg-indigo-50 text-indigo-700"
            }
          >
            {matchedPlan.schofee_course_id || matchedPlan.is_synced ? (
              <>
                <CheckCircle2 className="w-3 h-3 mr-1" /> {matchedPlan.name || `${matchedPlan.months}M Plan`}
              </>
            ) : (
              matchedPlan.name || `${matchedPlan.months}M Plan`
            )}
          </Badge>
        )}
      </div>

      {/* Loan Summary Metrics */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-xl border border-border/60 bg-card/80 p-2.5 sm:p-3">
          <span className="text-[11px] font-medium text-muted-foreground block">
            {matchedPlan ? "SchoFee Loan Total" : "Loan Principal"}
          </span>
          <span className="text-sm sm:text-base font-bold text-foreground">
            ₹{loanPrincipal.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 p-2.5 sm:p-3">
          <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300 block">
            Est. Monthly EMI
          </span>
          <span className="text-sm sm:text-base font-extrabold text-indigo-700 dark:text-indigo-300">
            ₹{estimatedEmi.toLocaleString("en-IN", { maximumFractionDigits: 2 })}/mo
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

      {/* Matched Month Plan Fee Breakdown */}
      {/* {matchedPlan && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl border border-indigo-200/60 bg-card/70 p-2.5 text-[11px]">
          <div>
            <span className="text-muted-foreground block">Institute Base</span>
            <span className="font-semibold">
              ₹{Number(matchedPlan.institute_base_amount || 0).toLocaleString("en-IN")}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block">ICSI Fees</span>
            <span className="font-semibold">
              ₹{Number(matchedPlan.icsi_fees_amount || 0).toLocaleString("en-IN")}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block">Processing Fee</span>
            <span className="font-semibold">
              ₹{Number(matchedPlan.schofee_processing_fee_amount || 0).toLocaleString("en-IN")}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block">SchoFee Base</span>
            <span className="font-semibold">
              ₹{Number(matchedPlan.schofee_base_amount || 0).toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      )} */}

      {/* Form Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            Loan Tenure (Months) *
          </Label>
          <Select
            value={String(activeTenure)}
            onValueChange={(val) => onTenureChange?.(Number(val))}
            disabled={disabled}
          >
            <SelectTrigger className="h-10 text-xs sm:text-sm bg-background">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tenureOptions.map((m) => {
                const plan = activeMonthPlans.find((p) => Number(p.months) === m);
                const planPrincipal = plan?.schofee_total_amount != null
                  ? Math.max(0, Number(plan.schofee_total_amount) - totalDeductions)
                  : loanPrincipal;
                const monthly = plan?.schofee_per_installment_amount != null && totalDeductions <= 0
                  ? Number(plan.schofee_per_installment_amount)
                  : Number((planPrincipal / m).toFixed(2));
                return (
                  <SelectItem key={m} value={String(m)}>
                    {m} Months (₹{monthly.toLocaleString("en-IN", { maximumFractionDigits: 2 })}/mo)
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            Down Payment / Token (₹)
          </Label>
          <Input
            type="number"
            name="downpayment_amount"
            min="0"
            max={Math.max(0, effectiveTotalFees)}
            value={downPayment || ""}
            disabled={disabled}
            onChange={(e) => {
              const val = Math.max(0, Math.min(effectiveTotalFees, Number(e.target.value) || 0));
              onDownPaymentChange?.(val);
            }}
            placeholder="0"
            className="h-10 text-xs sm:text-sm bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            Advance EMI
          </Label>
          <Input
            type="number"
            name="number_of_advance_emi"
            min="0"
            max={Math.max(0, activeTenure - 1)}
            value={advanceEmiCount || ""}
            disabled={disabled}
            onChange={(e) => {
              const maxAdv = Math.max(0, activeTenure - 1);
              const val = Math.max(0, Math.min(maxAdv, Math.trunc(Number(e.target.value) || 0)));
              onAdvanceEmiCountChange?.(val);
            }}
            placeholder="0"
            className="h-10 text-xs sm:text-sm bg-background"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-foreground">
            Discount Amount (₹)
          </Label>
          <Input
            type="number"
            name="discount_amount"
            min="0"
            max={Math.max(0, effectiveTotalFees - (downPayment || 0))}
            value={discountAmount || ""}
            disabled={disabled}
            onChange={(e) => {
              const maxDiscount = Math.max(0, effectiveTotalFees - (downPayment || 0));
              const val = Math.max(0, Math.min(maxDiscount, Number(e.target.value) || 0));
              onDiscountAmountChange?.(val);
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
