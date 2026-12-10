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
import { Textarea } from "@/components/ui/textarea";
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

interface RejectDialogProps {
  txn: FeeTransaction | null;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export function RejectDialog({
  txn,
  onClose,
  onSubmit,
}: RejectDialogProps) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<"reason">>({});

  useEffect(() => {
    setReason("");
    setFieldErrors({});
  }, [txn?.id]);

  const handleSubmit = () => {
    const errors = cleanErrors<"reason">({
      reason: validateRequired(reason, "Rejection reason"),
    });
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please enter a rejection reason.");
      return;
    }
    setFieldErrors({});
    onSubmit(reason.trim());
  };

  return (
    <Sheet open={!!txn} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">Reject Payment</SheetTitle>
          <SheetDescription>
            {txn?.studentName} · {txn && formatCurrency(txn.amount)}
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-1.5 py-2">
          <Label htmlFor="reject-payment-reason">Rejection Reason *</Label>
          <Textarea
            id="reject-payment-reason"
            placeholder="Reason for rejection"
            value={reason}
            maxLength={500}
            onChange={(e) => {
              setReason(e.target.value);
              if (fieldErrors.reason) setFieldErrors((prev) => ({ ...prev, reason: undefined }));
            }}
            rows={3}
            className={errorInputClass(Boolean(fieldErrors.reason))}
          />
          <FieldError message={fieldErrors.reason} />
        </div>
        <SheetFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-destructive hover:bg-destructive/90 text-white"
          >
            Reject
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
