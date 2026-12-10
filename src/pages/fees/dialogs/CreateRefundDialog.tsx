import { useEffect, useMemo, useState } from "react";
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
import { formatCurrency } from "@/lib/utils";
import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";

interface CreateRefundDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: { payment: string; amount: number; reason: string }) => void;
  payments: any[];
  students: any[];
  loading: boolean;
}

type RefundField = "selectedAdmissionId" | "paymentId" | "amount" | "reason";

export function CreateRefundDialog({
  open,
  onClose,
  onSubmit,
  payments,
  students,
  loading,
}: CreateRefundDialogProps) {
  const toast = useToast();
  const [selectedAdmissionId, setSelectedAdmissionId] = useState("");
  const [admissionPayments, setAdmissionPayments] = useState<any[]>([]);
  const [loadingAdmissionPayments, setLoadingAdmissionPayments] = useState(false);
  const [paymentId, setPaymentId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<RefundField>>({});

  const clearError = (field: RefundField) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const isGroupedMode = useMemo(() => {
    return payments.length > 0 && payments.some((p) => p.admission_id && !p.id);
  }, [payments]);

  useEffect(() => {
    if (!open || !isGroupedMode || !selectedAdmissionId) {
      setAdmissionPayments([]);
      return;
    }
    let cancelled = false;
    setLoadingAdmissionPayments(true);
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    axiosRequest({
      baseURL: import.meta.env.VITE_APP_BASE_URL,
      method: "GET",
      url: API.PAYMENTS.DETAIL(selectedAdmissionId),
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then((res) => {
        if (cancelled) return;
        const list = res?.data?.data?.payments || [];
        setAdmissionPayments(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setAdmissionPayments([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingAdmissionPayments(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, isGroupedMode, selectedAdmissionId]);

  const verifiedPayments = useMemo(() => {
    const source = isGroupedMode ? admissionPayments : payments;
    return source.filter((p) => ["verified", "approved", "credited"].includes(p.status));
  }, [isGroupedMode, admissionPayments, payments]);

  const selectedPayment = useMemo(() => {
    return verifiedPayments.find((p) => p.id === paymentId);
  }, [verifiedPayments, paymentId]);

  const maxRefundable = useMemo(() => {
    if (!selectedPayment) return 0;
    return Number(selectedPayment.amount) * 0.9;
  }, [selectedPayment]);

  useEffect(() => {
    if (selectedPayment) {
      setAmount(maxRefundable.toFixed(2));
      clearError("amount");
    } else {
      setAmount("");
    }
  }, [selectedPayment, maxRefundable]);

  useEffect(() => {
    if (open) {
      setSelectedAdmissionId("");
      setAdmissionPayments([]);
      setPaymentId("");
      setAmount("");
      setReason("");
      setFieldErrors({});
    }
  }, [open]);

  const handleSubmit = () => {
    let amountErr = selectedPayment
      ? validatePositiveNumber(amount, true, "Refund amount")
      : undefined;
    if (!amountErr && selectedPayment && Number(amount) > maxRefundable + 0.001) {
      amountErr = `Refund amount cannot exceed 90% (${formatCurrency(maxRefundable)}).`;
    }

    const errors = cleanErrors<RefundField>({
      selectedAdmissionId: isGroupedMode
        ? validateRequired(selectedAdmissionId, "Admission / Student")
        : undefined,
      paymentId: validateRequired(paymentId, "Payment"),
      amount: amountErr,
      reason: validateRequired(reason, "Reason for refund"),
    });

    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the errors before submitting.");
      return;
    }

    setFieldErrors({});
    onSubmit({
      payment: paymentId,
      amount: Number(amount),
      reason: reason.trim(),
    });
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">Create Refund Request</SheetTitle>
          <SheetDescription>
            Initiate a refund for a previously verified payment.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 my-2 text-sm">
          {isGroupedMode && (
            <div>
              <Label htmlFor="refund-admission">Select Admission / Student *</Label>
              <Select
                value={selectedAdmissionId}
                onValueChange={(val) => {
                  setSelectedAdmissionId(val);
                  setPaymentId("");
                  clearError("selectedAdmissionId");
                  clearError("paymentId");
                }}
              >
                <SelectTrigger
                  id="refund-admission"
                  className={errorInputClass(Boolean(fieldErrors.selectedAdmissionId), "mt-1")}
                >
                  <SelectValue placeholder="Select an admission" />
                </SelectTrigger>
                <SelectContent className="max-h-56 overflow-y-auto">
                  {payments.map((adm) => (
                    <SelectItem key={String(adm.admission_id)} value={String(adm.admission_id)}>
                      {adm.student_name || "Unknown"} — {adm.admission_code || `#${adm.admission_id}`} (Paid: {formatCurrency(Number(adm.total_paid || 0))})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={fieldErrors.selectedAdmissionId} />
            </div>
          )}

          <div>
            <Label htmlFor="refund-payment">Select Verified / Approved Payment *</Label>
            <Select
              value={paymentId}
              onValueChange={(val) => {
                setPaymentId(val);
                clearError("paymentId");
              }}
              disabled={isGroupedMode && (!selectedAdmissionId || loadingAdmissionPayments)}
            >
              <SelectTrigger
                id="refund-payment"
                className={errorInputClass(Boolean(fieldErrors.paymentId), "mt-1")}
              >
                <SelectValue
                  placeholder={
                    isGroupedMode && !selectedAdmissionId
                      ? "Select an admission first"
                      : loadingAdmissionPayments
                        ? "Loading payments..."
                        : "Select a payment receipt"
                  }
                />
              </SelectTrigger>
              <SelectContent className="max-h-56 overflow-y-auto">
                {verifiedPayments.map((p) => {
                  const s = students.find((x) => x.id === p.student);
                  const studentName = s?.full_name || p.student_name || "Unknown Student";
                  return (
                    <SelectItem key={p.id} value={p.id}>
                      {studentName} - {p.receipt_number || "No Receipt"} ({formatCurrency(Number(p.amount))})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
            <FieldError message={fieldErrors.paymentId} />
          </div>

          {selectedPayment && (
            <div>
              <Label htmlFor="refund-amount">
                Refund Amount * (Max 90%: {formatCurrency(maxRefundable)})
              </Label>
              <Input
                id="refund-amount"
                type="text"
                inputMode="decimal"
                className={errorInputClass(Boolean(fieldErrors.amount), "mt-1 font-mono")}
                value={amount}
                onChange={(e) => {
                  setAmount(sanitizeDecimal(e.target.value));
                  clearError("amount");
                }}
                placeholder="0.00"
              />
              <FieldError message={fieldErrors.amount} />
            </div>
          )}

          <div>
            <Label htmlFor="refund-reason">Reason for Refund *</Label>
            <Textarea
              id="refund-reason"
              className={errorInputClass(Boolean(fieldErrors.reason), "mt-1")}
              value={reason}
              maxLength={500}
              onChange={(e) => {
                setReason(e.target.value);
                clearError("reason");
              }}
              placeholder="e.g. Overcharged amount, student withdrew, etc."
              rows={3}
            />
            <FieldError message={fieldErrors.reason} />
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="bg-primary hover:bg-primary-dark text-primary-foreground font-semibold"
          >
            {loading ? "Creating..." : "Submit Refund"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
