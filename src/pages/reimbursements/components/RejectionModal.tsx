import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/useToast";
import { type FieldErrors, validateRequired, cleanErrors, hasErrors, firstError } from "@/utils/formValidation";
import { FieldError, errorInputClass } from "@/components/common/FieldError";

interface RejectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (reason: string) => void;
  isLoading: boolean;
}

export default function RejectionModal({
  open,
  onOpenChange,
  onSubmit,
  isLoading,
}: RejectionModalProps) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!open) {
      setReason("");
      setFieldErrors({});
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors = cleanErrors({
      reason: validateRequired(reason, "Rejection reason"),
    });
    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please provide a rejection reason.");
      return;
    }
    setFieldErrors({});
    onSubmit(reason.trim());
    setReason("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Reject Reimbursement</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="reason">Rejection Reason *</Label>
            <Textarea
              id="reason"
              maxLength={500}
              placeholder="E.g., Receipt is not readable, missing GST..."
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setFieldErrors((err) => ({ ...err, reason: undefined }));
              }}
              className={errorInputClass(Boolean(fieldErrors.reason), "resize-none")}
              rows={4}
            />
            <FieldError message={fieldErrors.reason} />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={isLoading}>
              {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Confirm Rejection
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
