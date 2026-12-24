import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { type FeesStructure } from "@/redux/slices/feesSlice";

interface ViewFeeStructureDialogProps {
  open: boolean;
  onClose: () => void;
  structure: FeesStructure | null;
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
}: ViewFeeStructureDialogProps) {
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
              <span className="font-semibold">{[ATTEMPT_LABELS[structure.attempt || ""] || structure.attempt, structure.year].filter(Boolean).join(" ")}</span>
            </div>
          )}
          {(() => {
            const ln = structure.level_name?.toLowerCase() || "";
            const isCseet = ln === "cseet";
            const isCsExecutive = ln === "cs executive" || ln === "cs_executive";
            const isCsProfessional = ln === "cs professional" || ln === "cs_professional";
            const hasAnyModule = [1, 2, 3, 4, 5].some((m) => Number((structure as any)[`institute_fees_module_${m}`] || 0) > 0);

            return (
              <>
                {(isCseet || isCsProfessional) && (
                  <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-medium">ICSI Reg. Fees</span>
                    <span className="font-semibold">{formatCurrency(Number(structure.icsi_registration_fees || 0))}</span>
                  </div>
                )}

                {(isCseet || isCsExecutive || isCsProfessional) && (
                  <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-medium">
                      ICSI Exam Fees {(isCsExecutive || isCsProfessional) ? "(Per Module)" : ""}
                    </span>
                    <span className="font-semibold">{formatCurrency(Number(structure.icsi_exam_fees || 0))}</span>
                  </div>
                )}

                {isCsExecutive && (
                  <>
                    <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                      <span className="text-muted-foreground font-medium">ICSI Reg. Fees (Via CSEET)</span>
                      <span className="font-semibold">{formatCurrency(Number(structure.icsi_registration_fees_via_cseet || 0))}</span>
                    </div>
                    <div className="flex justify-between items-center pb-1.5 border-b border-border/50">
                      <span className="text-muted-foreground font-medium">ICSI Reg. Fees (Direct)</span>
                      <span className="font-semibold">{formatCurrency(Number(structure.icsi_registration_fees_direct || 0))}</span>
                    </div>
                  </>
                )}

                {[1, 2, 3, 4, 5].map((mNum) => {
                  const val = Number((structure as any)[`institute_fees_module_${mNum}`] || 0);
                  if (val <= 0) return null;
                  return (
                    <div key={mNum} className="flex justify-between items-center pb-1.5 border-b border-border/50">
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
                          {Number(structure.installment_charge_percent ?? 1).toFixed(2)}% per installment
                        </span>
                      </div>
                    </>
                  )}
              </>
            );
          })()}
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
