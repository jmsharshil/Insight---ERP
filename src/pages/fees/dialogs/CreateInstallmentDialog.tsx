import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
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
import { cn, formatCurrency } from "@/lib/utils";
import { type FeesStructure, type StudentFee } from "@/redux/slices/feesSlice";

const toNumber = (value: any) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

interface CreateInstallmentDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: any) => void;
  students: any[];
  studentFees: StudentFee[];
  feeStructure: FeesStructure[];
  loading: boolean;
}

export function CreateInstallmentDialog({
  open,
  onClose,
  onSubmit,
  students,
  studentFees,
  feeStructure,
  loading,
}: CreateInstallmentDialogProps) {
  const toast = useToast();
  const [instStudentId, setInstStudentId] = useState("");
  const [instStudentFeeId, setInstStudentFeeId] = useState("");
  const [instTotalAmount, setInstTotalAmount] = useState(0);
  const [instItems, setInstItems] = useState<any[]>([]);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<string>>({});

  const clearError = (key: string) => {
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  useEffect(() => {
    if (open) {
      setInstStudentId("");
      setInstStudentFeeId("");
      setInstTotalAmount(0);
      setInstItems([]);
      setFieldErrors({});
    }
  }, [open]);

  const handleSubmit = () => {
    const rawErrors: FieldErrors<string> = {
      instStudentId: validateRequired(instStudentId, "Student"),
      instStudentFeeId: instStudentId
        ? validateRequired(instStudentFeeId, "Student fee record")
        : undefined,
    };

    if (instStudentFeeId) {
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
          rawErrors.items_total = `Sum of installments (${formatCurrency(sum)}) must equal ${formatCurrency(instTotalAmount)}.`;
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
    const payload = {
      student: instStudentId,
      student_fee_id: instStudentFeeId,
      total_amount: instTotalAmount,
      items: instItems.map((it) => ({
        amount: toNumber(it.amount),
        due_date: it.due_date,
      })),
    };
    onSubmit(payload);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Create Installment Plan</SheetTitle>
          <SheetDescription>
            Set up a multi-part payment schedule for a student's assigned fee.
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
              <Select
                value={instStudentFeeId}
                onValueChange={(val) => {
                  setInstStudentFeeId(val);
                  const selectedSf = studentFees.find((sf) => sf.id === val);
                  const totalDue = selectedSf ? Number(selectedSf.amount_due) : 0;
                  setInstTotalAmount(totalDue);
                  setInstItems([
                    { amount: String(Math.floor(totalDue / 2)), due_date: "" },
                    { amount: String(totalDue - Math.floor(totalDue / 2)), due_date: "" },
                  ]);
                  setFieldErrors({});
                }}
              >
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
                          {fs?.name || "Assigned Fee"} — Due:{" "}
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
            <div className="space-y-3">
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-xs font-semibold text-muted-foreground">
                  Installment Breakdown (Total: {formatCurrency(instTotalAmount)})
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs"
                  disabled={instItems.length >= 6}
                  onClick={() => {
                    setInstItems((prev) => {
                      if (prev.length >= 6) return prev;
                      const newCount = prev.length + 1;
                      const baseAmount = Math.floor(instTotalAmount / newCount);
                      const remainder = instTotalAmount - baseAmount * newCount;
                      const newItems = prev.map((item) => ({
                        ...item,
                        amount: String(baseAmount),
                      }));
                      newItems.push({
                        amount: String(baseAmount + remainder),
                        due_date: "",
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
                        <Label className="text-[10px] text-muted-foreground">Amount (₹) *</Label>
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
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-destructive mt-5"
                          onClick={() => {
                            setInstItems((prev) => {
                              const newItems = prev.filter((_, i) => i !== idx);
                              const newCount = newItems.length;
                              if (newCount === 0) return newItems;
                              const baseAmount = Math.floor(instTotalAmount / newCount);
                              const remainder = instTotalAmount - baseAmount * newCount;
                              return newItems.map((it, i) => ({
                                ...it,
                                amount: String(
                                  baseAmount + (i === newCount - 1 ? remainder : 0)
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

        <SheetFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={loading}
            onClick={handleSubmit}
          >
            {loading ? "Creating..." : "Create Plan"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
