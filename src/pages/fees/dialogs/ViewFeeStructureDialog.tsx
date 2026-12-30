import { useEffect, useState } from "react";
import { CheckCircle2, Landmark, Loader2, RefreshCw } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import {
  type FeeStructureMonthPlan,
  type FeesStructure,
} from "@/redux/slices/feesSlice";
import { financeService, extractFinanceError } from "@/service/financeService";
import { useToast } from "@/hooks/useToast";

interface ViewFeeStructureDialogProps {
  open: boolean;
  onClose: () => void;
  structure: FeesStructure | null;
  canSyncSchoFee?: boolean;
  onSynced?: () => void;
}

const ATTEMPT_LABELS: Record<string, string> = {
  jan: "January",
  feb: "February",
  mar: "March",
  apr: "April",
  may: "May",
  june: "June",
  jul: "July",
  aug: "August",
  sep: "September",
  oct: "October",
  nov: "November",
  dec: "December",
};

export function ViewFeeStructureDialog({
  open,
  onClose,
  structure,
  canSyncSchoFee = false,
  onSynced,
}: ViewFeeStructureDialogProps) {
  const toast = useToast();
  const [monthPlans, setMonthPlans] = useState<FeeStructureMonthPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!open || !structure?.id) {
      setMonthPlans([]);
      return;
    }

    const initial =
      (Array.isArray(structure.month_plans) && structure.month_plans) ||
      (Array.isArray(structure.schofee_month_plans) && structure.schofee_month_plans) ||
      [];
    setMonthPlans(initial);

    if (!Array.isArray(structure.installment_months) || structure.installment_months.length === 0) {
      return;
    }

    let cancelled = false;
    setPlansLoading(true);
    financeService
      .getFeeStructureSchoFeePlans(structure.id)
      .then((res) => {
        if (cancelled) return;
        const fetched = res?.month_plans || res?.results;
        if (Array.isArray(fetched)) setMonthPlans(fetched);
      })
      .catch(() => {
        // Keep nested month_plans from structure payload if endpoint is unavailable
      })
      .finally(() => {
        if (!cancelled) setPlansLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, structure]);

  const handleSyncSchoFee = async () => {
    if (!structure?.id) return;
    try {
      setSyncing(true);
      const res = await financeService.syncFeeStructureSchoFeeCourses(structure.id);
      const updated = res?.month_plans || res?.results;
      if (Array.isArray(updated)) setMonthPlans(updated);
      toast.success(res?.message || "Month-wise courses synced to SchoFee.");
      onSynced?.();
    } catch (err) {
      toast.error(extractFinanceError(err, "Failed to sync courses to SchoFee."));
    } finally {
      setSyncing(false);
    }
  };

  if (!structure) return null;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">Fee Structure Details</SheetTitle>
          <SheetDescription>
            Detailed information retrieved from the server for this structure.
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-3.5 py-3 border-y border-border my-2 text-sm">
          <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
            <span className="text-muted-foreground font-medium">Status</span>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-xs font-semibold border",
                structure.is_active
                  ? "bg-green-500/10 text-green-500 border-green-500/20"
                  : "bg-muted text-muted-foreground border-muted-foreground/20",
              )}
            >
              {structure.is_active ? "Active" : "Inactive"}
            </span>
          </div>
          <div className="flex justify-between items-start pb-1.5 border-b border-border/50">
            <span className="text-muted-foreground font-medium shrink-0">Name</span>
            <span className="font-semibold text-right max-w-[280px] break-words">
              {structure.name}
            </span>
          </div>
          <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
            <span className="text-muted-foreground font-medium">Course</span>
            <span className="font-semibold">{structure.course_name}</span>
          </div>
          <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
            <span className="text-muted-foreground font-medium">Level</span>
            <span className="font-semibold">{structure.level_name || "—"}</span>
          </div>
          {(structure.syllabus_name || structure.syllabus) && (
            <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
              <span className="text-muted-foreground font-medium">Syllabus</span>
              <span className="font-semibold">{structure.syllabus_name || structure.syllabus}</span>
            </div>
          )}
          {(structure.attempt || structure.year) && (
            <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
              <span className="text-muted-foreground font-medium">Session</span>
              <span className="font-semibold">
                {[ATTEMPT_LABELS[structure.attempt || ""] || structure.attempt, structure.year]
                  .filter(Boolean)
                  .join(" ")}
              </span>
            </div>
          )}
          {structure.course_tenure !== undefined &&
            structure.course_tenure !== null &&
            String(structure.course_tenure).trim() !== "" && (
              <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                <span className="text-muted-foreground font-medium">Course Tenure</span>
                <span className="font-semibold">
                  {/^\d+$/.test(String(structure.course_tenure).trim())
                    ? `${String(structure.course_tenure).trim()} Months`
                    : String(structure.course_tenure)}
                </span>
              </div>
            )}
          {(() => {
            const ln = structure.level_name?.toLowerCase() || "";
            const isCseet = ln === "cseet";
            const isCsExecutive = ln === "cs executive" || ln === "cs_executive";
            const isCsProfessional = ln === "cs professional" || ln === "cs_professional";
            const hasAnyModule = [1, 2, 3, 4, 5].some(
              (m) => Number((structure as any)[`institute_fees_module_${m}`] || 0) > 0,
            );

            return (
              <>
                {(isCseet || isCsProfessional) && (
                  <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-medium">ICSI Reg. Fees</span>
                    <span className="font-semibold">
                      {formatCurrency(Number(structure.icsi_registration_fees || 0))}
                    </span>
                  </div>
                )}

                {(isCseet || isCsExecutive || isCsProfessional) && (
                  <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-medium">
                      ICSI Exam Fees {isCsExecutive || isCsProfessional ? "(Per Module)" : ""}
                    </span>
                    <span className="font-semibold">
                      {formatCurrency(Number(structure.icsi_exam_fees || 0))}
                    </span>
                  </div>
                )}

                {isCsExecutive && (
                  <>
                    <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                      <span className="text-muted-foreground font-medium">
                        ICSI Reg. Fees (Via CSEET)
                      </span>
                      <span className="font-semibold">
                        {formatCurrency(Number(structure.icsi_registration_fees_via_cseet || 0))}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                      <span className="text-muted-foreground font-medium">
                        ICSI Reg. Fees (Direct)
                      </span>
                      <span className="font-semibold">
                        {formatCurrency(Number(structure.icsi_registration_fees_direct || 0))}
                      </span>
                    </div>
                  </>
                )}

                {[1, 2, 3, 4, 5].map((mNum) => {
                  const val = Number((structure as any)[`institute_fees_module_${mNum}`] || 0);
                  if (val <= 0) return null;
                  return (
                    <div
                      key={mNum}
                      className="flex justify-between items-center pb-1.5 border-b border-border/50"
                    >
                      <span className="text-muted-foreground font-medium">Module {mNum} Fee</span>
                      <span className="font-semibold">{formatCurrency(val)}</span>
                    </div>
                  );
                })}
                <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                  <span className="text-muted-foreground font-medium">
                    {isCsExecutive || isCsProfessional || hasAnyModule
                      ? "All Modules Fee"
                      : "Institute Fee"}
                  </span>
                  <span className="font-semibold text-primary">
                    {formatCurrency(Number(structure.total_amount))}
                  </span>
                </div>
                {Number(structure.token_amount || 0) > 0 && (
                  <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-medium">Token Amount</span>
                    <span className="font-semibold">
                      {formatCurrency(Number(structure.token_amount))}
                    </span>
                  </div>
                )}
                {structure.after_24_hours_till_15_days_amount !== null &&
                  structure.after_24_hours_till_15_days_amount !== undefined &&
                  structure.after_24_hours_till_15_days_amount !== "" && (
                    <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                      <span className="text-muted-foreground font-medium">
                        After 24 Hours Till 15 Days Amount
                      </span>
                      <span className="font-semibold">
                        {formatCurrency(Number(structure.after_24_hours_till_15_days_amount))}
                      </span>
                    </div>
                  )}
                {Array.isArray(structure.installment_months) &&
                  structure.installment_months.length > 0 && (
                    <>
                      <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                        <span className="text-muted-foreground font-medium">
                          Installment Months
                        </span>
                        <span className="font-semibold">
                          {structure.installment_months.join(", ")} Months
                        </span>
                      </div>
                      <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                        <span className="text-muted-foreground font-medium">
                          Installment Charge (%)
                        </span>
                        <span className="font-semibold">
                          {Number(structure.installment_charge_percent ?? 1).toFixed(2)}% per
                          installment
                        </span>
                      </div>
                      <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                        <span className="text-muted-foreground font-medium">
                          SchoFee Processing Fee (%)
                        </span>
                        <span className="font-semibold">
                          {Number(structure.schofee_processing_fee_percent ?? 1).toFixed(2)}%
                        </span>
                      </div>
                    </>
                  )}
              </>
            );
          })()}

          {/* Month-Wise Sub Fee Structures & SchoFee Course Sync */}
          {Array.isArray(structure.installment_months) &&
            structure.installment_months.length > 0 && (
              <div className="rounded-xl border border-indigo-200/80 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Landmark className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="text-xs font-bold text-foreground">
                      SchoFee Month-Wise Plans ({monthPlans.length})
                    </span>
                  </div>
                  {canSyncSchoFee && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={syncing || plansLoading}
                      onClick={handleSyncSchoFee}
                      className="h-7 text-xs gap-1.5 bg-background"
                    >
                      {syncing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      {syncing ? "Syncing..." : "Sync to SchoFee"}
                    </Button>
                  )}
                </div>

                {plansLoading ? (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Loading month-wise SchoFee plans...
                  </div>
                ) : monthPlans.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No month-wise sub fee structures generated yet. Save or click &quot;Sync to
                    SchoFee&quot; to build them.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {monthPlans.map((plan) => {
                      const synced = Boolean(plan.schofee_course_id || plan.is_synced);
                      return (
                        <div
                          key={`${plan.months}-${plan.name || plan.id}`}
                          className="rounded-lg border border-border bg-card p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-semibold text-foreground">
                              {plan.name || `${structure.name}_${plan.months}M`}{" "}
                              <span className="text-muted-foreground font-normal">
                                ({plan.months} Months)
                              </span>
                            </div>
                            <Badge
                              variant="outline"
                              className={
                                synced
                                  ? "text-[10px] border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "text-[10px] border-amber-200 bg-amber-50 text-amber-800"
                              }
                            >
                              {synced ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 mr-1" /> Synced
                                </>
                              ) : (
                                "Pending Sync"
                              )}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                            {plan.institute_total_amount != null && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Institute Total:</span>
                                <span className="font-medium">
                                  {formatCurrency(Number(plan.institute_total_amount))}
                                </span>
                              </div>
                            )}
                            {plan.icsi_fees_amount != null && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">ICSI Fees:</span>
                                <span className="font-medium">
                                  {formatCurrency(Number(plan.icsi_fees_amount))}
                                </span>
                              </div>
                            )}
                            {plan.schofee_processing_fee_amount != null && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Processing Fee:</span>
                                <span className="font-medium">
                                  {formatCurrency(Number(plan.schofee_processing_fee_amount))}
                                </span>
                              </div>
                            )}
                            {plan.schofee_total_amount != null && (
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">SchoFee Total:</span>
                                <span className="font-bold text-indigo-700 dark:text-indigo-300">
                                  {formatCurrency(Number(plan.schofee_total_amount))}
                                </span>
                              </div>
                            )}
                            {plan.schofee_per_installment_amount != null && (
                              <div className="flex justify-between col-span-2 pt-1 border-t border-border/50">
                                <span className="text-muted-foreground">
                                  SchoFee Per Installment:
                                </span>
                                <span className="font-bold text-foreground">
                                  {formatCurrency(Number(plan.schofee_per_installment_amount))}/mo
                                </span>
                              </div>
                            )}
                          </div>

                          {plan.schofee_course_id && (
                            <p className="text-[10px] font-mono text-muted-foreground truncate">
                              Course ID: {plan.schofee_course_id}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

          {structure.description && (
            <div className="pt-1.5">
              <span className="text-muted-foreground font-medium block mb-1">Description</span>
              <p className="text-xs text-muted-foreground bg-muted/30 p-2.5 rounded-lg border leading-relaxed">
                {structure.description}
              </p>
            </div>
          )}
          {structure.created_at && (
            <div className="flex justify-between items-center pt-1.5 text-xs text-muted-foreground">
              <span>Created At</span>
              <span>{formatDate(structure.created_at)}</span>
            </div>
          )}
        </div>
        <SheetFooter>
          <Button
            onClick={onClose}
            className="w-full bg-primary hover:bg-primary-dark text-primary-foreground"
          >
            Close
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
