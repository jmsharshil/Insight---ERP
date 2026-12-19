import { useEffect, useMemo, useState } from "react";
import { Calendar, CheckCircle2, Info, Plus, Sparkles, Trash2 } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/useToast";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  type FieldErrors,
  sanitizeDecimal,
  validateRequired,
  validatePositiveNumber,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { type FeesStructure, type StudentFee } from "@/redux/slices/feesSlice";

const toNumber = (value: any) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const getTodayISO = () => new Date().toISOString().split("T")[0];

const addDaysISO = (baseDateStr: string, days: number): string => {
  if (!baseDateStr) return "";
  const dt = new Date(`${baseDateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return "";
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().split("T")[0];
};

type PlanMode = "fee_structure" | "custom";

interface CreateInstallmentDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: any) => void;
  students: any[];
  studentFees: StudentFee[];
  feeStructure: FeesStructure[];
  loading: boolean;
  initialStudentId?: string;
  initialStudentFeeId?: string;
}

export function CreateInstallmentDialog({
  open,
  onClose,
  onSubmit,
  students,
  studentFees,
  feeStructure,
  loading,
  initialStudentId,
  initialStudentFeeId,
}: CreateInstallmentDialogProps) {
  const toast = useToast();
  const [instStudentId, setInstStudentId] = useState("");
  const [instStudentFeeId, setInstStudentFeeId] = useState("");
  const [planMode, setPlanMode] = useState<PlanMode>("fee_structure");
  const [startDate, setStartDate] = useState(getTodayISO());
  const [instTotalAmount, setInstTotalAmount] = useState(0);
  const [instItems, setInstItems] = useState<{ amount: string; due_date: string }[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<string>>({});

  const clearError = (key: string) => {
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const selectedStudentFee = useMemo(
    () => studentFees.find((sf) => String(sf.id) === String(instStudentFeeId)),
    [studentFees, instStudentFeeId],
  );

  const linkedFeeStructure = useMemo(() => {
    if (!selectedStudentFee) return undefined;
    return feeStructure.find(
      (fs) =>
        String(fs.id) === String(selectedStudentFee.fee_structure) ||
        (selectedStudentFee.fee_name && fs.name === selectedStudentFee.fee_name),
    );
  }, [feeStructure, selectedStudentFee]);

  const configuredFeeSchedule = useMemo(() => {
    if (!linkedFeeStructure) return [];
    const amounts = [
      linkedFeeStructure.installment_1_amount,
      linkedFeeStructure.installment_2_amount,
      linkedFeeStructure.installment_3_amount,
      linkedFeeStructure.installment_4_amount,
    ]
      .map((val) => toNumber(val))
      .filter((val) => val > 0);

    return amounts.map((amt, idx) => ({
      index: idx + 1,
      amount: amt,
      due_date: addDaysISO(startDate, (idx + 1) * 30),
    }));
  }, [linkedFeeStructure, startDate]);

  const hasFeeStructureInstallments = configuredFeeSchedule.length > 0;

  const isCseetLevel = useMemo(() => {
    const selectedStudent = students.find((s) => String(s.id) === String(instStudentId));
    const levelHint = [
      linkedFeeStructure?.level_name,
      linkedFeeStructure?.course_name,
      (selectedStudentFee as any)?.course_name,
      selectedStudent?.course,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return levelHint.includes("cseet");
  }, [students, instStudentId, linkedFeeStructure, selectedStudentFee]);

  const autoApproveThreshold = isCseetLevel ? 2 : 4;
  const activeItemCount =
    planMode === "fee_structure" ? configuredFeeSchedule.length : instItems.length;
  const requiresApproval = activeItemCount > autoApproveThreshold;

  const populateCustomDefaults = (totalDue: number) => {
    const first = Math.floor(totalDue / 2);
    const second = Number((totalDue - first).toFixed(2));
    setInstItems([
      { amount: String(first), due_date: addDaysISO(startDate, 30) },
      { amount: String(second), due_date: addDaysISO(startDate, 60) },
    ]);
  };

  const handleSelectStudentFee = (val: string) => {
    setInstStudentFeeId(val);
    const sf = studentFees.find((item) => String(item.id) === String(val));
    const totalDue = sf ? Number(sf.amount_due) : 0;
    setInstTotalAmount(totalDue);

    const matchedFs = sf
      ? feeStructure.find(
          (fs) =>
            String(fs.id) === String(sf.fee_structure) ||
            (sf.fee_name && fs.name === sf.fee_name),
        )
      : undefined;
    const hasDefaults = matchedFs
      ? [
          matchedFs.installment_1_amount,
          matchedFs.installment_2_amount,
          matchedFs.installment_3_amount,
          matchedFs.installment_4_amount,
        ].some((a) => toNumber(a) > 0)
      : false;

    setPlanMode(hasDefaults ? "fee_structure" : "custom");
    populateCustomDefaults(totalDue);
    setFieldErrors({});
  };

  useEffect(() => {
    if (!open) return;
    setStartDate(getTodayISO());
    setFieldErrors({});
    if (initialStudentId) {
      setInstStudentId(initialStudentId);
      if (initialStudentFeeId) {
        handleSelectStudentFee(initialStudentFeeId);
      } else {
        setInstStudentFeeId("");
        setInstTotalAmount(0);
        setInstItems([]);
      }
    } else {
      setInstStudentId("");
      setInstStudentFeeId("");
      setPlanMode("fee_structure");
      setInstTotalAmount(0);
      setInstItems([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialStudentId, initialStudentFeeId]);

  const handleSubmit = () => {
    const rawErrors: FieldErrors<string> = {
      instStudentId: validateRequired(instStudentId, "Student"),
      instStudentFeeId: instStudentId
        ? validateRequired(instStudentFeeId, "Student fee record")
        : undefined,
    };

    if (instStudentFeeId) {
      if (planMode === "fee_structure") {
        rawErrors.startDate = validateRequired(startDate, "Start date");
        if (!hasFeeStructureInstallments) {
          rawErrors.items_total =
            "The linked fee structure does not have installment amounts configured. Switch to Custom Schedule.";
        }
      } else {
        if (instItems.length === 0) {
          rawErrors.items_total = "Please add at least one installment.";
        } else {
          instItems.forEach((item, idx) => {
            rawErrors[`item_amount_${idx}`] = validatePositiveNumber(
              item.amount,
              true,
              `Installment ${idx + 1} amount`,
            );
            rawErrors[`item_due_${idx}`] = validateRequired(
              item.due_date,
              `Installment ${idx + 1} due date`,
            );
          });
          const sum = instItems.reduce((acc, curr) => acc + toNumber(curr.amount), 0);
          if (Math.abs(sum - instTotalAmount) >= 0.01) {
            rawErrors.items_total = `Sum of installments (${formatCurrency(sum)}) must equal amount due (${formatCurrency(instTotalAmount)}).`;
          }
        }
      }
    }

    const errors = cleanErrors(rawErrors);
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the errors before creating the plan.");
      return;
    }

    setFieldErrors({});
    const payload =
      planMode === "fee_structure"
        ? {
            student_fee_id: instStudentFeeId,
            start_date: startDate,
          }
        : {
            student_fee_id: instStudentFeeId,
            items: instItems.map((it) => ({
              amount: toNumber(it.amount).toFixed(2),
              due_date: it.due_date,
            })),
          };
    onSubmit(payload);
  };

  const feeStructureTotal = configuredFeeSchedule.reduce((acc, item) => acc + item.amount, 0);

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Create Installment Plan</SheetTitle>
          <SheetDescription>
            Use the fee structure&apos;s default installment schedule or build a custom schedule.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 my-2 text-sm">
          <div>
            <Label className="text-xs font-semibold">Select Student *</Label>
            <Select
              value={instStudentId}
              onValueChange={(val) => {
                setInstStudentId(val);
                setInstStudentFeeId("");
                setInstItems([]);
                setFieldErrors({});
              }}
            >
              <SelectTrigger className={errorInputClass(Boolean(fieldErrors.instStudentId), "mt-1")}>
                <SelectValue placeholder="Select a student" />
              </SelectTrigger>
              <SelectContent className="max-h-56 overflow-y-auto">
                {students.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.full_name} ({s.admission_number})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={fieldErrors.instStudentId} />
          </div>

          {instStudentId && (
            <div>
              <Label className="text-xs font-semibold">Select Student Fee Record *</Label>
              <Select value={instStudentFeeId} onValueChange={handleSelectStudentFee}>
                <SelectTrigger className={errorInputClass(Boolean(fieldErrors.instStudentFeeId), "mt-1")}>
                  <SelectValue placeholder="Select assigned fee" />
                </SelectTrigger>
                <SelectContent className="max-h-56 overflow-y-auto">
                  {studentFees
                    .filter((sf) => sf.student === instStudentId)
                    .map((sf) => {
                      const fs = feeStructure.find((x) => x.id === sf.fee_structure);
                      return (
                        <SelectItem key={sf.id} value={sf.id}>
                          {fs?.name || sf.fee_name || "Assigned Fee"} — Due:{" "}
                          {formatCurrency(Number(sf.amount_due))}
                        </SelectItem>
                      );
                    })}
                </SelectContent>
              </Select>
              <FieldError message={fieldErrors.instStudentFeeId} />
            </div>
          )}

          {instStudentFeeId && (
            <div className="space-y-4">
              {/* Plan Mode Selector */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted/50 border border-border">
                <button
                  type="button"
                  onClick={() => {
                    setPlanMode("fee_structure");
                    setFieldErrors({});
                  }}
                  className={cn(
                    "px-3 py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5",
                    planMode === "fee_structure"
                      ? "bg-background text-foreground shadow-sm border border-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  Fee Structure Schedule
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlanMode("custom");
                    if (instItems.length === 0) populateCustomDefaults(instTotalAmount);
                    setFieldErrors({});
                  }}
                  className={cn(
                    "px-3 py-2 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5",
                    planMode === "custom"
                      ? "bg-background text-foreground shadow-sm border border-border"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Calendar className="w-3.5 h-3.5 text-primary" />
                  Custom Schedule
                </button>
              </div>

              {/* Approval Policy Hint */}
              {activeItemCount > 0 && (
                <div
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs flex items-start gap-2",
                    requiresApproval
                      ? "bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300"
                      : "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300",
                  )}
                >
                  {requiresApproval ? (
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>
                    {requiresApproval
                      ? `${activeItemCount} installments exceeds the auto-approval threshold (${autoApproveThreshold} for ${isCseetLevel ? "CSEET" : "CS Executive / Professional"}). Plan will be created as Pending Approval.`
                      : `${activeItemCount} installment${activeItemCount === 1 ? "" : "s"} is within the auto-approval threshold (up to ${autoApproveThreshold}). Plan will be Auto-Approved.`}
                  </span>
                </div>
              )}

              {planMode === "fee_structure" ? (
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="inst-start-date" className="text-xs font-semibold">
                      Schedule Start Date *
                    </Label>
                    <Input
                      id="inst-start-date"
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        clearError("startDate");
                      }}
                      className={errorInputClass(Boolean(fieldErrors.startDate), "h-9 text-xs mt-1")}
                    />
                    <FieldError message={fieldErrors.startDate} />
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Installment due dates are scheduled automatically (+30, +60, +90, +120 days from start date).
                    </p>
                  </div>

                  {hasFeeStructureInstallments ? (
                    <div className="rounded-xl border border-border overflow-hidden bg-card">
                      <div className="px-3 py-2 bg-muted/40 border-b border-border flex justify-between items-center text-xs">
                        <span className="font-semibold text-foreground">
                          {linkedFeeStructure?.name || "Fee Structure"} Installments
                        </span>
                        <span className="font-mono font-semibold text-primary">
                          Total: {formatCurrency(feeStructureTotal)}
                        </span>
                      </div>
                      <div className="divide-y divide-border text-xs">
                        {configuredFeeSchedule.map((item) => (
                          <div
                            key={item.index}
                            className="px-3 py-2 flex items-center justify-between"
                          >
                            <span className="text-muted-foreground font-medium">
                              Installment {item.index}
                            </span>
                            <div className="flex items-center gap-3">
                              <span className="text-muted-foreground">
                                Due: {item.due_date ? formatDate(item.due_date) : "—"}
                              </span>
                              <span className="font-mono font-semibold text-foreground">
                                {formatCurrency(item.amount)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-amber-400/60 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-300 space-y-2">
                      <p>
                        The linked fee structure does not have <code>installment_1..4_amount</code> configured yet.
                      </p>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => {
                          setPlanMode("custom");
                          populateCustomDefaults(instTotalAmount);
                        }}
                      >
                        Switch to Custom Schedule
                      </Button>
                    </div>
                  )}
                  <FieldError message={fieldErrors.items_total} />
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b pb-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Custom Breakdown (Due: {formatCurrency(instTotalAmount)})
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        setInstItems((prev) => {
                          const newCount = prev.length + 1;
                          const baseAmount = Math.floor(instTotalAmount / newCount);
                          const remainder = Number((instTotalAmount - baseAmount * newCount).toFixed(2));
                          const newItems = prev.map((item) => ({
                            ...item,
                            amount: String(baseAmount),
                          }));
                          newItems.push({
                            amount: String(baseAmount + remainder),
                            due_date: addDaysISO(startDate, newCount * 30),
                          });
                          return newItems;
                        });
                        clearError("items_total");
                      }}
                    >
                      <Plus className="w-3 h-3 mr-1" /> Add Installment
                    </Button>
                  </div>

                  <div className="space-y-2 overflow-y-auto pr-1">
                    {instItems.map((item, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex gap-2 items-start">
                          <div className="flex-1">
                            <Label className="text-[10px] text-muted-foreground">
                              Installment {idx + 1} Amount (₹) *
                            </Label>
                            <Input
                              type="text"
                              inputMode="decimal"
                              placeholder="Amount"
                              className={errorInputClass(Boolean(fieldErrors[`item_amount_${idx}`]), "h-8 text-xs mt-0.5")}
                              value={item.amount}
                              onChange={(e) => {
                                const newItems = [...instItems];
                                newItems[idx].amount = sanitizeDecimal(e.target.value);
                                setInstItems(newItems);
                                clearError(`item_amount_${idx}`);
                                clearError("items_total");
                              }}
                            />
                            <FieldError message={fieldErrors[`item_amount_${idx}`]} />
                          </div>
                          <div className="flex-1">
                            <Label className="text-[10px] text-muted-foreground">Due Date *</Label>
                            <Input
                              type="date"
                              className={errorInputClass(Boolean(fieldErrors[`item_due_${idx}`]), "h-8 text-xs mt-0.5")}
                              value={item.due_date}
                              onChange={(e) => {
                                const newItems = [...instItems];
                                newItems[idx].due_date = e.target.value;
                                setInstItems(newItems);
                                clearError(`item_due_${idx}`);
                              }}
                            />
                            <FieldError message={fieldErrors[`item_due_${idx}`]} />
                          </div>
                          {instItems.length > 1 && (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-destructive mt-5"
                              onClick={() => {
                                setInstItems((prev) => {
                                  const newItems = prev.filter((_, i) => i !== idx);
                                  const newCount = newItems.length;
                                  if (newCount === 0) return newItems;
                                  const baseAmount = Math.floor(instTotalAmount / newCount);
                                  const remainder = Number((instTotalAmount - baseAmount * newCount).toFixed(2));
                                  return newItems.map((it, i) => ({
                                    ...it,
                                    amount: String(
                                      baseAmount + (i === newCount - 1 ? remainder : 0),
                                    ),
                                  }));
                                });
                                setFieldErrors({});
                              }}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {(() => {
                    const sum = instItems.reduce((acc, curr) => acc + toNumber(curr.amount), 0);
                    const isCorrect = Math.abs(sum - instTotalAmount) < 0.01;
                    return (
                      <div>
                        <div className="flex justify-between items-center text-xs mt-2 border-t pt-2">
                          <span className="text-muted-foreground">Sum of installments:</span>
                          <span
                            className={cn(
                              "font-bold",
                              isCorrect ? "text-green-600" : "text-destructive",
                            )}
                          >
                            {formatCurrency(sum)} / {formatCurrency(instTotalAmount)}
                          </span>
                        </div>
                        <FieldError message={fieldErrors.items_total} />
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={loading} onClick={handleSubmit}>
            {loading ? "Creating..." : "Create Plan"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
