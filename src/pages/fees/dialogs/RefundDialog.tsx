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
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/useToast";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  type FieldErrors,
  validateRequired,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { formatCurrency } from "@/lib/utils";
import { type FeeTransaction } from "@/constants/dummy/fees";

interface RefundDialogProps {
  txn: FeeTransaction | null;
  onClose: () => void;
  onApprove: (r: string) => void;
}

export function RefundDialog({
  txn,
  onClose,
  onApprove,
}: RefundDialogProps) {
  const toast = useToast();
  const [ref, setRef] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<"ref">>({});

  useEffect(() => {
    setRef("");
    setFieldErrors({});
  }, [txn?.id]);

  const handleSubmit = () => {
    const errors = cleanErrors<"ref">({
      ref: validateRequired(ref, "Transaction reference"),
    });
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please enter a transaction reference.");
      return;
    }
    setFieldErrors({});
    onApprove(ref.trim());
  };

  return (
    <Sheet open={!!txn} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">Approve Refund</SheetTitle>
          <SheetDescription>
            {txn?.studentName} · {txn && formatCurrency(txn.amount)}
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-1.5 py-2">
          <Label htmlFor="refund-txn-ref">Transaction Ref *</Label>
          <Input
            id="refund-txn-ref"
            value={ref}
            maxLength={100}
            onChange={(e) => {
              setRef(e.target.value);
              if (fieldErrors.ref) setFieldErrors((prev) => ({ ...prev, ref: undefined }));
            }}
            className={errorInputClass(Boolean(fieldErrors.ref), "mt-1")}
            placeholder="TXN..."
          />
          <FieldError message={fieldErrors.ref} />
        </div>
        <SheetFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-primary hover:bg-primary-dark text-primary-foreground"
          >
            Process Refund
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
