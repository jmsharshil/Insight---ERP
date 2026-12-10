import { useEffect, useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/useToast";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  type FieldErrors,
  sanitizeDecimal,
  validateRequired,
  validatePositiveNumber,
  validateNonNegativeNumber,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { formatCurrency } from "@/lib/utils";
import { type FeesStructure } from "@/redux/slices/feesSlice";

interface AssignStudentFeeDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: any) => void;
  students: any[];
  feeStructures: FeesStructure[];
  loading: boolean;
}

type AssignField = "studentId" | "feeStructureId" | "totalAmount" | "discount" | "discountReason" | "dueDate";

export function AssignStudentFeeDialog({
  open,
  onClose,
  onSubmit,
  students,
  feeStructures,
  loading,
}: AssignStudentFeeDialogProps) {
  const toast = useToast();
  const [studentId, setStudentId] = useState("");
  const [feeStructureId, setFeeStructureId] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [discount, setDiscount] = useState("0");
  const [discountReason, setDiscountReason] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<AssignField>>({});

  const clearError = (field: AssignField) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  useEffect(() => {
    if (feeStructureId) {
      const selectedFs = feeStructures.find((fs) => fs.id === feeStructureId);
      if (selectedFs) {
        setTotalAmount(String(selectedFs.total_amount));
        clearError("totalAmount");
      }
    } else {
      setTotalAmount("");
    }
  }, [feeStructureId, feeStructures]);

  useEffect(() => {
    if (open) {
      setStudentId("");
      setFeeStructureId("");
      setTotalAmount("");
      setDiscount("0");
      setDiscountReason("");
      setDueDate("");
      setFieldErrors({});
    }
  }, [open]);

  const handleSave = () => {
    const numTotal = Number(totalAmount || 0);
    const numDiscount = Number(discount || 0);
    let discountErr = validateNonNegativeNumber(discount, false, "Discount amount");
    if (!discountErr && numTotal > 0 && numDiscount > numTotal) {
      discountErr = "Discount cannot exceed total amount.";
    }

    const errors = cleanErrors<AssignField>({
      studentId: validateRequired(studentId, "Student"),
      feeStructureId: validateRequired(feeStructureId, "Fee structure"),
      totalAmount: validatePositiveNumber(totalAmount, true, "Total amount"),
      discount: discountErr,
      dueDate: validateRequired(dueDate, "Due date"),
    });

    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the errors before assigning.");
      return;
    }

    setFieldErrors({});
    onSubmit({
      student: studentId,
      fee_structure: feeStructureId,
      total_amount: parseFloat(totalAmount),
      discount: parseFloat(discount) || 0,
      discount_reason: discountReason.trim() || undefined,
      due_date: dueDate,
    });
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && !loading && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">Assign Student Fee</SheetTitle>
          <SheetDescription>
            Assign a fee structure to a student and optionally configure a discount.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-3">
          <div className="space-y-1.5">
            <Label htmlFor="student">Student *</Label>
            <Select
              value={studentId}
              onValueChange={(val) => {
                setStudentId(val);
                clearError("studentId");
              }}
            >
              <SelectTrigger id="student" className={errorInputClass(Boolean(fieldErrors.studentId))}>
                <SelectValue placeholder="Select student..." />
              </SelectTrigger>
              <SelectContent className="max-h-60 overflow-y-auto">
                {students.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.full_name} ({s.admission_number})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={fieldErrors.studentId} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fee_structure">Fee Structure *</Label>
            <Select
              value={feeStructureId}
              onValueChange={(val) => {
                setFeeStructureId(val);
                clearError("feeStructureId");
              }}
            >
              <SelectTrigger id="fee_structure" className={errorInputClass(Boolean(fieldErrors.feeStructureId))}>
                <SelectValue placeholder="Select fee structure..." />
              </SelectTrigger>
              <SelectContent>
                {feeStructures.map((fs) => (
                  <SelectItem key={fs.id} value={fs.id}>
                    {fs.name} ({formatCurrency(Number(fs.total_amount))})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={fieldErrors.feeStructureId} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="total_amount">Total Amount *</Label>
              <Input
                id="total_amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={totalAmount}
                onChange={(e) => {
                  setTotalAmount(sanitizeDecimal(e.target.value));
                  clearError("totalAmount");
                  clearError("discount");
                }}
                className={errorInputClass(Boolean(fieldErrors.totalAmount))}
              />
              <FieldError message={fieldErrors.totalAmount} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="discount">Discount Amount</Label>
              <Input
                id="discount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={discount}
                onChange={(e) => {
                  setDiscount(sanitizeDecimal(e.target.value));
                  clearError("discount");
                }}
                className={errorInputClass(Boolean(fieldErrors.discount))}
              />
              <FieldError message={fieldErrors.discount} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="discount_reason">Discount Reason</Label>
            <Input
              id="discount_reason"
              placeholder="e.g. Early bird discount, Scholarship"
              value={discountReason}
              maxLength={250}
              onChange={(e) => {
                setDiscountReason(e.target.value);
                clearError("discountReason");
              }}
              disabled={parseFloat(discount || "0") <= 0}
              className={errorInputClass(Boolean(fieldErrors.discountReason))}
            />
            <FieldError message={fieldErrors.discountReason} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="due_date">Due Date *</Label>
            <Input
              id="due_date"
              type="date"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                clearError("dueDate");
              }}
              className={errorInputClass(Boolean(fieldErrors.dueDate))}
            />
            <FieldError message={fieldErrors.dueDate} />
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={loading}
            className="bg-primary hover:bg-primary-dark text-primary-foreground"
          >
            {loading ? "Assigning..." : "Assign Fee"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
