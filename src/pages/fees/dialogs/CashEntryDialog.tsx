import { useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { DUMMY_STUDENTS } from "@/constants/dummy/students";

interface CashEntryDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { studentId: string; amount: number; remarks: string }) => void;
}

export function CashEntryDialog({
  open,
  onClose,
  onSubmit,
}: CashEntryDialogProps) {
  const toast = useToast();
  const [studentId, setStudentId] = useState(DUMMY_STUDENTS[0].id);
  const [amount, setAmount] = useState("");
  const [remarks, setRemarks] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<"studentId" | "amount" | "remarks">>({});

  useEffect(() => {
    if (open) {
      setStudentId(DUMMY_STUDENTS[0].id);
      setAmount("");
      setRemarks("");
      setFieldErrors({});
    }
  }, [open]);

  const handleSubmit = () => {
    const errors = cleanErrors<"studentId" | "amount" | "remarks">({
      studentId: validateRequired(studentId, "Student"),
      amount: validatePositiveNumber(amount, true, "Amount"),
    });
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the errors before submitting.");
      return;
    }
    setFieldErrors({});
    onSubmit({ studentId, amount: Number(amount), remarks: remarks.trim() });
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">Add Cash Entry</SheetTitle>
        </SheetHeader>
        <div className="space-y-3 py-2">
          <div>
            <Label>Student *</Label>
            <Select
              value={studentId}
              onValueChange={(val) => {
                setStudentId(val);
                if (fieldErrors.studentId) setFieldErrors((prev) => ({ ...prev, studentId: undefined }));
              }}
            >
              <SelectTrigger className={errorInputClass(Boolean(fieldErrors.studentId), "mt-1")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DUMMY_STUDENTS.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={fieldErrors.studentId} />
          </div>
          <div>
            <Label htmlFor="cash-entry-amount">Amount *</Label>
            <Input
              id="cash-entry-amount"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => {
                setAmount(sanitizeDecimal(e.target.value));
                if (fieldErrors.amount) setFieldErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              className={errorInputClass(Boolean(fieldErrors.amount), "mt-1")}
            />
            <FieldError message={fieldErrors.amount} />
          </div>
          <div>
            <Label htmlFor="cash-entry-remarks">Remarks</Label>
            <Textarea
              id="cash-entry-remarks"
              value={remarks}
              maxLength={300}
              onChange={(e) => {
                setRemarks(e.target.value);
                if (fieldErrors.remarks) setFieldErrors((prev) => ({ ...prev, remarks: undefined }));
              }}
              rows={2}
              className={errorInputClass(Boolean(fieldErrors.remarks), "mt-1")}
            />
            <FieldError message={fieldErrors.remarks} />
          </div>
        </div>
        <SheetFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-primary hover:bg-primary-dark text-primary-foreground"
          >
            Submit
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
