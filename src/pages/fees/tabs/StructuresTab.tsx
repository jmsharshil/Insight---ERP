import { motion } from "framer-motion";
import { Pencil, Trash2, BookOpen, GraduationCap, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { type FeesStructure } from "@/redux/slices/feesSlice";
import { StructuresSkeleton } from "@/components/common/Skeletons";

interface StructuresTabProps {
  feeStructure: FeesStructure[];
  loading?: boolean;
  viewLoadingId?: string | null;
  handleCardClick?: (id: string) => void;
  isAccountant: boolean;
  isAdmin: boolean;
  setEditingStructure: (fs: FeesStructure) => void;
  setDeleteOpen: (fs: FeesStructure) => void;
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

export default function StructuresTab({
  feeStructure,
  loading,
  viewLoadingId,
  handleCardClick,
  isAccountant,
  isAdmin,
  setEditingStructure,
  setDeleteOpen,
}: StructuresTabProps) {
  if (loading) {
    return <StructuresSkeleton />;
  }

  if (feeStructure?.length === 0) {
    return (
      <div className="col-span-full py-12 text-center text-muted-foreground bg-muted/20 border border-dashed rounded-xl">
        No fee structures created yet. Click &quot;Create Fee Structure&quot; to begin.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {feeStructure.map((fs: any) => (
        <motion.div
          key={fs.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => handleCardClick?.(fs.id)}
          className={cn(
            "relative bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between",
            handleCardClick && "cursor-pointer",
          )}
        >
          {viewLoadingId === fs.id && (
            <div className="absolute inset-0 bg-background/50 rounded-2xl flex items-center justify-center backdrop-blur-[1px] z-10">
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
            </div>
          )}
          <div>
            <div className="flex justify-between items-start mb-3">
              <div className="space-y-1 pr-2">
                <h3 className="font-heading font-semibold text-lg text-card-foreground leading-snug">
                  {fs.name}
                </h3>
                {(fs.is_combo || (fs.name && /combo/i.test(fs.name))) && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border border-purple-300 dark:border-purple-700">
                    Combo Offer (CSEET + Executive)
                  </span>
                )}
              </div>
              <span
                className={cn(
                  "px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap",
                  fs.is_active !== false
                    ? "bg-green-500/10 text-green-600 border-green-500/20"
                    : "bg-muted text-muted-foreground border-muted-foreground/20"
                )}
              >
                {fs.is_active !== false ? "Active" : "Inactive"}
              </span>
            </div>

            <div className="space-y-2.5 mb-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <BookOpen className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="font-medium">Course:</span>
                <span className="text-card-foreground font-semibold truncate">
                  {fs.course_name || "—"}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <GraduationCap className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="font-medium">Level:</span>
                <span className="text-card-foreground font-semibold truncate">
                  {fs.level_name || "—"}
                </span>
              </div>
              {(fs.syllabus_name || fs.syllabus) && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <BookOpen className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="font-medium">Syllabus:</span>
                  <span className="text-card-foreground font-semibold truncate">
                    {fs.syllabus_name || fs.syllabus}
                  </span>
                </div>
              )}
              {(fs.attempt || fs.year) && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="font-medium">Session:</span>
                  <span className="text-card-foreground font-semibold truncate">
                    {[ATTEMPT_LABELS[fs.attempt || ""] || fs.attempt, fs.year].filter(Boolean).join(" ")}
                  </span>
                </div>
              )}
              {fs.course_tenure !== undefined &&
                fs.course_tenure !== null &&
                String(fs.course_tenure).trim() !== "" && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="font-medium">Course Tenure:</span>
                    <span className="text-card-foreground font-semibold truncate">
                      {/^\d+$/.test(String(fs.course_tenure).trim())
                        ? `${String(fs.course_tenure).trim()} Months`
                        : String(fs.course_tenure)}
                    </span>
                  </div>
                )}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="font-medium">Created:</span>
                <span className="text-card-foreground">
                  {formatDate(fs.created_at)}
                </span>
              </div>
            </div>

            <div className="border-t pt-3.5 mb-4 space-y-2">
              {(() => {
                const ln = fs.level_name?.toLowerCase() || "";
                const isCseet = ln === "cseet";
                const isCsExecutive = ln === "cs executive" || ln === "cs_executive";
                const isCsProfessional = ln === "cs professional" || ln === "cs_professional";
                const hasAnyModule = [1, 2, 3, 4, 5].some((m) => Number((fs as any)[`institute_fees_module_${m}`] || 0) > 0);
                
                return (
                  <>
                    {(isCseet || isCsProfessional) && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">ICSI Reg. Fees</span>
                        <span className="font-medium text-card-foreground">{formatCurrency(Number(fs.icsi_registration_fees || 0))}</span>
                      </div>
                    )}
                    {(isCseet || isCsExecutive || isCsProfessional) && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">
                          ICSI Exam Fees {(isCsExecutive || isCsProfessional) ? "(Per Module)" : ""}
                        </span>
                        <span className="font-medium text-card-foreground">{formatCurrency(Number(fs.icsi_exam_fees || 0))}</span>
                      </div>
                    )}
                    {isCsExecutive && (
                      <>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-muted-foreground">ICSI Reg. (Via CSEET)</span>
                          <span className="font-medium text-card-foreground">{formatCurrency(Number(fs.icsi_registration_fees_via_cseet || 0))}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-muted-foreground">ICSI Reg. (Direct)</span>
                          <span className="font-medium text-card-foreground">{formatCurrency(Number(fs.icsi_registration_fees_direct || 0))}</span>
                        </div>
                      </>
                    )}
                    {(() => {
                      const activeModules = [1, 2, 3, 4, 5].filter(
                        (m) => Number((fs as any)[`institute_fees_module_${m}`] || 0) > 0
                      );
                      if (activeModules.length === 0) return null;
                      return (
                        <div className="grid grid-cols-2 gap-2 text-xs bg-muted/40 p-2 rounded-lg border border-border/50">
                          {activeModules.map((mNum) => (
                            <div key={mNum}>
                              <span className="text-muted-foreground block text-[10px]">Module {mNum}</span>
                              <span className="font-semibold text-card-foreground">
                                {formatCurrency(Number((fs as any)[`institute_fees_module_${mNum}`] || 0))}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                    {Number(fs.token_amount || 0) > 0 && (
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-muted-foreground">Token Amount</span>
                        <span className="font-medium text-card-foreground">
                          {formatCurrency(Number(fs.token_amount))}
                        </span>
                      </div>
                    )}
                    {fs.after_24_hours_till_15_days_amount !== null &&
                      fs.after_24_hours_till_15_days_amount !== undefined &&
                      fs.after_24_hours_till_15_days_amount !== "" && (
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-muted-foreground">After 24 Hrs – 15 Days</span>
                          <span className="font-medium text-card-foreground">
                            {formatCurrency(Number(fs.after_24_hours_till_15_days_amount))}
                          </span>
                        </div>
                      )}
                    {(() => {
                      const months = Array.isArray(fs.installment_months)
                        ? fs.installment_months
                        : [];
                      const chargePct = fs.installment_charge_percent ?? "1.00";
                      if (months.length === 0) return null;
                      return (
                        <div className="text-xs bg-muted/40 p-2 rounded-lg border border-border/50 space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-muted-foreground text-[10px] uppercase font-medium">
                              Installment Options
                            </span>
                            <span className="text-[10px] text-primary font-semibold">
                              +{Number(chargePct).toFixed(2)}% / inst.
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {months.map((m) => (
                              <span
                                key={m}
                                className="px-1.5 py-0.5 rounded bg-background border border-border text-[11px] font-semibold"
                              >
                                {m} Months
                              </span>
                            ))}
                          </div>
                          {(() => {
                            const plans = fs.month_plans || fs.schofee_month_plans || [];
                            if (!Array.isArray(plans) || plans.length === 0) return null;
                            const syncedCount = plans.filter(
                              (p: any) => Boolean(p?.schofee_course_id || p?.is_synced)
                            ).length;
                            return (
                              <div className="flex justify-between items-center pt-1 border-t border-border/50 text-[10px]">
                                <span className="text-muted-foreground">SchoFee Courses</span>
                                <span
                                  className={cn(
                                    "font-semibold",
                                    syncedCount === plans.length
                                      ? "text-emerald-600"
                                      : "text-amber-700"
                                  )}
                                >
                                  {syncedCount}/{plans.length} synced
                                </span>
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })()}
                    <div className="flex justify-between items-center border-t border-dashed pt-2">
                      <span className="text-xs font-bold text-card-foreground">
                        {isCsExecutive || isCsProfessional || hasAnyModule
                          ? "All Modules Fee"
                          : "Institute Fee"}
                      </span>
                      <span className="font-mono text-primary text-lg font-bold">
                        {formatCurrency(Number(fs.total_amount))}
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>

          {(isAccountant || isAdmin) && (
            <div className="flex gap-2.5 border-t pt-3.5">
              <Button
                size="sm"
                variant="outline"
                className="flex-1 gap-1.5"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingStructure(fs);
                }}
              >
                <Pencil className="w-3.5 h-3.5" /> Edit
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-destructive hover:bg-destructive/10 gap-1.5"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteOpen(fs);
                }}
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </Button>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
