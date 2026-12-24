import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Calendar, CheckCircle2, Info } from "lucide-react";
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
  validateRequired,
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
  const [selectedMonths, setSelectedMonths] = useState<string>("");
  const [startDate, setStartDate] = useState(getTodayISO());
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

  const monthOptions = useMemo(() => {
    if (!linkedFeeStructure || !Array.isArray(linkedFeeStructure.installment_months)) {
      return [];
    }
    return Array.from(
      new Set(
        linkedFeeStructure.installment_months
          .map((m) => Math.trunc(Number(m)))
          .filter((m) => Number.isFinite(m) && m > 0),
      ),
    ).sort((a, b) => a - b);
  }, [linkedFeeStructure]);

  const chargePercent = useMemo(() => {
    const raw = linkedFeeStructure?.installment_charge_percent;
    if (raw === undefined || raw === null || raw === "") return 1;
    const val = Number(raw);
    return Number.isFinite(val) && val >= 0 ? val : 1;
  }, [linkedFeeStructure]);

  // Base fee B = (original_total_amount || total_amount) - discount
  const baseFeeAmount = useMemo(() => {
    if (!selectedStudentFee) return 0;
    const orig =
      selectedStudentFee.original_total_amount !== undefined &&
      selectedStudentFee.original_total_amount !== null &&
      selectedStudentFee.original_total_amount !== ""
        ? toNumber(selectedStudentFee.original_total_amount)
        : toNumber(selectedStudentFee.total_amount);
    const discount = toNumber(selectedStudentFee.discount);
    return Math.max(0, orig - discount);
  }, [selectedStudentFee]);

  // Token paid already (deducted from installment 1 first, with overflow carryover)
  const tokenPaidAmount = useMemo(() => {
    if (!selectedStudentFee) return 0;
    return Math.max(0, toNumber(selectedStudentFee.amount_paid));
  }, [selectedStudentFee]);

  const previewSchedule = useMemo(() => {
    const n = parseInt(selectedMonths, 10);
    if (!selectedStudentFee || !Number.isFinite(n) || n <= 0 || baseFeeAmount <= 0) {
      return null;
    }
    const perInstallment = Math.round((baseFeeAmount / n) * (1 + chargePercent / 100));
    const totalAfterInstallment = perInstallment * n;
    let remainingToken = tokenPaidAmount;

    const items = Array.from({ length: n }, (_, idx) => {
      const deducted = Math.min(remainingToken, perInstallment);
      remainingToken = Math.max(0, remainingToken - deducted);
      const netAmount = Math.max(0, perInstallment - deducted);
      return {
        index: idx + 1,
        original_amount: perInstallment,
        token_deducted: deducted,
        amount: netAmount,
        due_date: addDaysISO(startDate, (idx + 1) * 30),
        is_paid: netAmount === 0,
      };
    });

    const netRemaining = items.reduce((sum, it) => sum + it.amount, 0);
    const totalTokenDeducted = items.reduce((sum, it) => sum + it.token_deducted, 0);

    return {
      months: n,
      chargePercent,
      baseFeeAmount,
      perInstallment,
      totalAfterInstallment,
      totalTokenDeducted,
      netRemaining,
      items,
    };
  }, [selectedStudentFee, selectedMonths, startDate, baseFeeAmount, chargePercent, tokenPaidAmount]);

  const handleSelectStudentFee = (val: string) => {
    setInstStudentFeeId(val);
    const sf = studentFees.find((item) => String(item.id) === String(val));
    const matchedFs = sf
      ? feeStructure.find(
          (fs) =>
            String(fs.id) === String(sf.fee_structure) ||
            (sf.fee_name && fs.name === sf.fee_name),
        )
      : undefined;

    const opts = Array.isArray(matchedFs?.installment_months)
      ? Array.from(
          new Set(
            matchedFs!.installment_months
              .map((m) => Math.trunc(Number(m)))
              .filter((m) => Number.isFinite(m) && m > 0),
          ),
        ).sort((a, b) => a - b)
      : [];

    setSelectedMonths(opts.length > 0 ? String(opts[0]) : "");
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
        setSelectedMonths("");
      }
    } else {
      setInstStudentId("");
      setInstStudentFeeId("");
      setSelectedMonths("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialStudentId, initialStudentFeeId]);

  const handleSubmit = () => {
    const rawErrors: FieldErrors<string> = {
      instStudentId: validateRequired(instStudentId, "Student"),
      instStudentFeeId: instStudentId
        ? validateRequired(instStudentFeeId, "Student fee record")
        : undefined,
      startDate: instStudentFeeId ? validateRequired(startDate, "Start date") : undefined,
      installment_months:
        instStudentFeeId && monthOptions.length === 0
          ? "No installment month options are configured on this Fee Structure."
          : instStudentFeeId && !selectedMonths
            ? "Please select an installment month option."
            : undefined,
    };

    const errors = cleanErrors(rawErrors);
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the errors before creating the plan.");
      return;
    }

    setFieldErrors({});
    onSubmit({
      student_fee_id: instStudentFeeId,
      installment_months: parseInt(selectedMonths, 10),
      start_date: startDate,
    });
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Create Installment Plan</SheetTitle>
          <SheetDescription>
            Choose a month option configured on the student&apos;s Fee Structure. Plans always start in Pending Approval for Super Admin review.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-4">
          {/* Student Selector */}
          <div>
            <Label>Select Student *</Label>
            <Select
              value={instStudentId}
              onValueChange={(val) => {
                setInstStudentId(val);
                setInstStudentFeeId("");
                setSelectedMonths("");
                setFieldErrors({});
                const matching = studentFees.filter(
                  (sf) => String(sf.student) === String(val) && Number(sf.amount_due) > 0,
                );
                if (matching.length === 1) {
                  handleSelectStudentFee(matching[0].id);
                }
              }}
            >
              <SelectTrigger
                className={errorInputClass(Boolean(fieldErrors.instStudentId), "mt-1")}
              >
                <SelectValue placeholder="Choose a student..." />
              </SelectTrigger>
              <SelectContent>
                {students.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.full_name} {s.admission_number ? `(${s.admission_number})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={fieldErrors.instStudentId} />
          </div>

          {/* Student Fee Selector */}
          {instStudentId && (
            <div>
              <Label>Select Student Fee Record *</Label>
              <Select
                value={instStudentFeeId}
                onValueChange={(val) => {
                  handleSelectStudentFee(val);
                  clearError("instStudentFeeId");
                }}
              >
                <SelectTrigger
                  className={errorInputClass(Boolean(fieldErrors.instStudentFeeId), "mt-1")}
                >
                  <SelectValue placeholder="Choose fee record..." />
                </SelectTrigger>
                <SelectContent>
                  {studentFees
                    .filter((sf) => String(sf.student) === String(instStudentId))
                    .map((sf) => {
                      const fs = feeStructure.find(
                        (f) => String(f.id) === String(sf.fee_structure),
                      );
                      return (
                        <SelectItem key={sf.id} value={sf.id}>
                          {fs?.name || sf.fee_name || "Fee"} — Due: {formatCurrency(Number(sf.amount_due))}
                        </SelectItem>
                      );
                    })}
                  {studentFees.filter((sf) => String(sf.student) === String(instStudentId)).length === 0 && (
                    <div className="p-2 text-xs text-muted-foreground">
                      No fee records found for this student.
                    </div>
                  )}
                </SelectContent>
              </Select>
              <FieldError message={fieldErrors.instStudentFeeId} />
            </div>
          )}

          {/* Month Option + Start Date */}
          {instStudentFeeId && (
            <div className="space-y-4">
              <div className="p-3 bg-muted/40 rounded-lg border border-border grid grid-cols-3 gap-2 text-xs">
                <div>
                  <span className="text-muted-foreground block">Base Fee</span>
                  <span className="font-bold text-foreground">
                    {formatCurrency(baseFeeAmount)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Paid / Token</span>
                  <span className="font-bold text-emerald-600">
                    {formatCurrency(tokenPaidAmount)}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Surcharge Rate</span>
                  <span className="font-bold text-primary">
                    {chargePercent.toFixed(2)}% / inst.
                  </span>
                </div>
              </div>

              {monthOptions.length === 0 ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    The linked fee structure (<strong>{linkedFeeStructure?.name || selectedStudentFee?.fee_name || "Fee Structure"}</strong>) does not have <code>installment_months</code> configured yet. Please edit the Fee Structure to add month options (e.g. 2, 4, 6).
                  </span>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label>Installment Months *</Label>
                    <Select
                      value={selectedMonths}
                      onValueChange={(val) => {
                        setSelectedMonths(val);
                        clearError("installment_months");
                      }}
                    >
                      <SelectTrigger
                        className={errorInputClass(Boolean(fieldErrors.installment_months), "mt-1")}
                      >
                        <SelectValue placeholder="Choose months..." />
                      </SelectTrigger>
                      <SelectContent>
                        {monthOptions.map((m) => (
                          <SelectItem key={m} value={String(m)}>
                            {m} Months ({m} Installments)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={fieldErrors.installment_months} />
                  </div>

                  <div>
                    <Label className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                      Start Date *
                    </Label>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        clearError("startDate");
                      }}
                      className={errorInputClass(Boolean(fieldErrors.startDate), "mt-1")}
                    />
                    <FieldError message={fieldErrors.startDate} />
                  </div>
                </div>
              )}

              {/* Super Admin Approval Notice */}
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Every installment plan starts as <strong>Pending Approval</strong> and notifies <strong>Super Admin</strong>. Students will only see and pay installments after Super Admin approval.
                </span>
              </div>

              {/* Live Calculated Preview */}
              {previewSchedule && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-lg bg-primary/5 border border-primary/20 text-xs">
                    <div>
                      <span className="text-muted-foreground block">Per Installment</span>
                      <span className="font-bold font-mono text-foreground">
                        {formatCurrency(previewSchedule.perInstallment)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Total After Inst.</span>
                      <span className="font-bold font-mono text-primary">
                        {formatCurrency(previewSchedule.totalAfterInstallment)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Token Deducted</span>
                      <span className="font-bold font-mono text-emerald-600">
                        -{formatCurrency(previewSchedule.totalTokenDeducted)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Net Payable</span>
                      <span className="font-bold font-mono text-foreground">
                        {formatCurrency(previewSchedule.netRemaining)}
                      </span>
                    </div>
                  </div>

                  <div className="border border-border rounded-xl overflow-hidden bg-card">
                    <div className="px-3 py-2 bg-muted/40 border-b border-border flex items-center justify-between text-xs">
                      <span className="font-semibold">
                        Schedule Preview ({previewSchedule.months} Monthly Installments)
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        +30 days spacing
                      </span>
                    </div>
                    <div className="divide-y divide-border">
                      {previewSchedule.items.map((item) => (
                        <div
                          key={item.index}
                          className="px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-semibold text-foreground flex items-center gap-1.5">
                              <span>Installment {item.index}</span>
                              {item.is_paid && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-green-500/10 text-green-600 border border-green-500/20">
                                  <CheckCircle2 className="w-3 h-3" /> Covered by Token
                                </span>
                              )}
                            </div>
                            <div className="text-muted-foreground">
                              Due: {item.due_date ? formatDate(item.due_date) : "—"}
                              {item.token_deducted > 0 && (
                                <span className="ml-2 text-emerald-600">
                                  (Gross {formatCurrency(item.original_amount)} − Token{" "}
                                  {formatCurrency(item.token_deducted)})
                                </span>
                              )}
                            </div>
                          </div>
                          <div
                            className={cn(
                              "font-mono font-bold text-sm",
                              item.is_paid ? "text-emerald-600" : "text-foreground",
                            )}
                          >
                            {formatCurrency(item.amount)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || (Boolean(instStudentFeeId) && monthOptions.length === 0)}
            className="bg-primary hover:bg-primary-dark text-primary-foreground"
          >
            {loading ? "Creating..." : "Create Plan"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
