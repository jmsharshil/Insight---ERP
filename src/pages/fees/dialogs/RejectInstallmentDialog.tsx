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

interface RejectInstallmentDialogProps {
  installment: any | null;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export function RejectInstallmentDialog({
  installment,
  onClose,
  onSubmit,
}: RejectInstallmentDialogProps) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<"reason">>({});
  
  useEffect(() => {
    if (installment) {
      setReason("");
      setFieldErrors({});
    }
  }, [installment?.id]);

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
    <Sheet open={!!installment} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">Reject Installment Plan</SheetTitle>
          <SheetDescription>
            Provide a reason for rejecting the installment plan for{" "}
            <span className="font-semibold">
              {installment?.student_name || installment?.student?.full_name || "—"}
            </span>.
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-1.5 my-2 text-sm">
          <Label htmlFor="rejection-reason" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Rejection Reason *
          </Label>
          <Textarea
            id="rejection-reason"
            placeholder="Type rejection reason here..."
            value={reason}
            maxLength={500}
            onChange={(e) => {
              setReason(e.target.value);
              if (fieldErrors.reason) setFieldErrors((prev) => ({ ...prev, reason: undefined }));
            }}
            rows={3}
            className={errorInputClass(Boolean(fieldErrors.reason), "mt-1")}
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
            Reject Plan
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
