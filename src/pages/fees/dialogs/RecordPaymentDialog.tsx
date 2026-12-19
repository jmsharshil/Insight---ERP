import { useEffect, useMemo, useRef, useState } from "react";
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
import { formatCurrency, formatDate } from "@/lib/utils";
import { type StudentFee } from "@/redux/slices/feesSlice";
import { X, CheckCircle2, FileImage } from "lucide-react";

const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024;

type RecordPaymentField =
  | "selectedStudentId"
  | "studentFeeId"
  | "amount"
  | "mode"
  | "txnRef"
  | "date"
  | "paymentProof"
  | "note";

interface RecordPaymentDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: any) => void;
  studentFees: StudentFee[];
  installments: any[];
  studentId?: string;
  students?: any[];
  bankAccounts?: any[];
  loading: boolean;
  initialStudentId?: string;
  initialStudentFeeId?: string;
  initialInstallmentItemId?: string;
}

export function RecordPaymentDialog({
  open,
  onClose,
  onSubmit,
  studentFees,
  installments,
  studentId: fixedStudentId,
  students,
  bankAccounts = [],
  loading,
  initialStudentId,
  initialStudentFeeId,
  initialInstallmentItemId,
}: RecordPaymentDialogProps) {
  const toast = useToast();
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [studentFeeId, setStudentFeeId] = useState("");
  const [installmentItemId, setInstallmentItemId] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("dd");
  const [txnRef, setTxnRef] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [note, setNote] = useState("");
  const [bankAccountId, setBankAccountId] = useState("");
  const [paymentProof, setPaymentProof] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<RecordPaymentField>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clearError = (field: RecordPaymentField) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  // Determine active student ID
  const studentId = fixedStudentId || selectedStudentId;

  // Filter student fees for the selected student if we are in admin mode
  const filteredStudentFees = useMemo(() => {
    if (students && selectedStudentId) {
      return studentFees.filter((sf) => String(sf.student) === String(selectedStudentId));
    }
    return studentFees;
  }, [students, selectedStudentId, studentFees]);

  const matchingPlans = useMemo(() => {
    if (!studentFeeId) return [];
    return installments.filter(
      (inst) =>
        String(inst.student_fee) === String(studentFeeId) ||
        String(inst.student_fee?.id) === String(studentFeeId)
    );
  }, [studentFeeId, installments]);

  const approvedPlan = useMemo(
    () =>
      matchingPlans.find(
        (inst) => String(inst.status || "").toLowerCase() === "approved"
      ),
    [matchingPlans]
  );

  const hasPendingInstallmentPlan = useMemo(
    () =>
      !approvedPlan &&
      matchingPlans.some((inst) => {
        const st = String(inst.status || "").toLowerCase();
        return st === "pending_approval" || st === "pending";
      }),
    [approvedPlan, matchingPlans]
  );

  const availableInstallmentItems = useMemo(() => {
    if (!approvedPlan || !approvedPlan.items) return [];
    return approvedPlan.items.filter((item: any) => !item.is_paid);
  }, [approvedPlan]);

  useEffect(() => {
    if (open) {
      setSelectedStudentId(initialStudentId || "");
      setStudentFeeId(initialStudentFeeId || "");
      setInstallmentItemId(initialInstallmentItemId || "");
      setAmount("");
      setMode("dd");
      setTxnRef("");
      setDate(new Date().toISOString().split("T")[0]);
      setNote("");
      setBankAccountId("");
      setPaymentProof(null);
      setFieldErrors({});
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, [open, initialStudentId, initialStudentFeeId, initialInstallmentItemId]);

  useEffect(() => {
    if (studentFeeId) {
      const selected = filteredStudentFees.find((sf) => sf.id === studentFeeId);
      if (selected) {
        setAmount(String(selected.amount_due));
        clearError("amount");
      }
    } else {
      setAmount("");
    }
  }, [studentFeeId, filteredStudentFees]);

  useEffect(() => {
    if (installmentItemId && installmentItemId !== "none" && availableInstallmentItems.length > 0) {
      const selectedItem = availableInstallmentItems.find((item: any) => item.id === installmentItemId);
      if (selectedItem) {
        setAmount(String(selectedItem.amount));
        clearError("amount");
      }
    }
  }, [installmentItemId, availableInstallmentItems]);

  const handleSave = () => {
    const proofErr =
      paymentProof && paymentProof.size > MAX_PROOF_SIZE_BYTES
        ? "Payment proof file must be 5 MB or smaller."
        : undefined;

    const errors = cleanErrors<RecordPaymentField>({
      selectedStudentId: students ? validateRequired(selectedStudentId, "Student") : undefined,
      studentFeeId: validateRequired(studentFeeId, "Fee allocation"),
      amount: validatePositiveNumber(amount, true, "Amount"),
      mode: validateRequired(mode, "Payment mode"),
      txnRef: mode === "cash" ? undefined : validateRequired(txnRef, "Transaction reference"),
      date: validateRequired(date, "Payment date"),
      paymentProof: proofErr,
    });

    if (!studentId && !students) {
      toast.error("Student information is missing.");
      return;
    }

    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fill in all required fields.");
      return;
    }

    setFieldErrors({});
    const formData = new FormData();
    formData.append("student", studentId);
    formData.append("student_fee", studentFeeId);
    formData.append("amount", String(parseFloat(amount)));
    formData.append("payment_mode", mode);
    formData.append("transaction_ref", txnRef.trim());
    formData.append("payment_date", date);
    if (note.trim()) formData.append("note", note.trim());
    if (installmentItemId && installmentItemId !== "none") {
      formData.append("installment_item", installmentItemId);
    }
    if (bankAccountId && bankAccountId !== "none") {
      formData.append("bank_account", bankAccountId);
    }
    if (paymentProof) {
      formData.append("payment_proof", paymentProof);
    }
    onSubmit(formData);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && !loading && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">Record Payment</SheetTitle>
          <SheetDescription>
            Submit your fee payment details for verification.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-3">
          <div className="space-y-1.5">
            <Label>Payment Proof <span className="text-muted-foreground text-xs font-normal">(Optional)</span></Label>
            <div
              className={errorInputClass(
                Boolean(fieldErrors.paymentProof),
                "relative rounded-xl border-2 border-dashed p-4 text-center transition-all duration-200 cursor-pointer hover:border-primary/50 hover:bg-primary/5"
              )}
              style={{ borderColor: paymentProof && !fieldErrors.paymentProof ? 'hsl(var(--primary))' : undefined }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/*,.pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file && file.size > MAX_PROOF_SIZE_BYTES) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      paymentProof: "Payment proof file must be 5 MB or smaller.",
                    }));
                    setPaymentProof(null);
                    e.target.value = "";
                    return;
                  }
                  if (file) {
                    setPaymentProof(file);
                    clearError("paymentProof");
                  }
                }}
              />
              {paymentProof ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center bg-green-100">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                  </div>
                  <span className="text-sm font-medium text-green-700 truncate max-w-xs">
                    {paymentProof.name}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPaymentProof(null);
                      clearError("paymentProof");
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                  >
                    <X className="w-3 h-3 mr-1" /> Remove
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 py-1">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center bg-muted">
                    <FileImage className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <span className="font-semibold text-primary">Click to upload</span> screenshot or receipt
                  </div>
                  <p className="text-xs text-muted-foreground/70">JPG, PNG or PDF (max. 5MB)</p>
                </div>
              )}
            </div>
            <FieldError message={fieldErrors.paymentProof} />
          </div>

          {students && (
            <div className="space-y-1.5">
              <Label htmlFor="student-select">Select Student *</Label>
              <Select
                value={selectedStudentId}
                onValueChange={(v) => {
                  setSelectedStudentId(v);
                  setStudentFeeId("");
                  setInstallmentItemId("");
                  clearError("selectedStudentId");
                  clearError("studentFeeId");
                }}
              >
                <SelectTrigger
                  id="student-select"
                  className={errorInputClass(Boolean(fieldErrors.selectedStudentId))}
                >
                  <SelectValue placeholder="Select a student..." />
                </SelectTrigger>
                <SelectContent className="max-h-60 overflow-y-auto">
                  {students.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.full_name} ({s.admission_number || "No Admin No"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={fieldErrors.selectedStudentId} />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="student-fee">Select Fee Allocation *</Label>
            <Select
              value={studentFeeId}
              onValueChange={(val) => {
                setStudentFeeId(val);
                setInstallmentItemId("");
                clearError("studentFeeId");
              }}
              disabled={students && !selectedStudentId}
            >
              <SelectTrigger
                id="student-fee"
                className={errorInputClass(Boolean(fieldErrors.studentFeeId))}
              >
                <SelectValue placeholder={students && !selectedStudentId ? "Select student first..." : "Select fee structure..."} />
              </SelectTrigger>
              <SelectContent>
                {filteredStudentFees.map((sf) => (
                  <SelectItem key={sf.id} value={sf.id}>
                    (Outstanding: {formatCurrency(Number(sf.amount_due))})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={fieldErrors.studentFeeId} />
          </div>

          {hasPendingInstallmentPlan && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
              An installment plan for this fee is currently <strong>Pending Approval</strong>. Payments linked to it cannot be verified until the plan is approved.
            </div>
          )}

          {availableInstallmentItems.length > 0 && (
            <div className="space-y-1.5">
              <Label htmlFor="installment-item">Select Installment (Optional)</Label>
              <Select value={installmentItemId} onValueChange={setInstallmentItemId}>
                <SelectTrigger id="installment-item">
                  <SelectValue placeholder="Pay for installment..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Don't link to an installment</SelectItem>
                  {availableInstallmentItems.map((item: any, idx: number) => (
                    <SelectItem key={item.id} value={item.id}>
                      Installment {idx + 1} (Amount: {formatCurrency(Number(item.amount))}, Due: {formatDate(item.due_date)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="payment-amount">Amount *</Label>
              <Input
                id="payment-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => {
                  setAmount(sanitizeDecimal(e.target.value));
                  clearError("amount");
                }}
                className={errorInputClass(Boolean(fieldErrors.amount))}
              />
              <FieldError message={fieldErrors.amount} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="payment-mode">Payment Mode *</Label>
              <Select
                value={mode}
                onValueChange={(val) => {
                  setMode(val);
                  clearError("mode");
                  if (val === "cash") clearError("txnRef");
                }}
              >
                <SelectTrigger id="payment-mode" className={errorInputClass(Boolean(fieldErrors.mode))}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="upi">UPI</SelectItem>
                  <SelectItem value="online">Online Payment</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="dd">Demand Draft</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                </SelectContent>
              </Select>
              <FieldError message={fieldErrors.mode} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="txn-ref">
                Transaction Reference {mode === "cash" ? "(Optional)" : "*"}
              </Label>
              <Input
                id="txn-ref"
                placeholder="e.g. TXN12345678"
                value={txnRef}
                maxLength={100}
                onChange={(e) => {
                  setTxnRef(e.target.value);
                  clearError("txnRef");
                }}
                className={errorInputClass(Boolean(fieldErrors.txnRef))}
              />
              <FieldError message={fieldErrors.txnRef} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="payment-date">Payment Date *</Label>
              <Input
                id="payment-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  clearError("date");
                }}
                className={errorInputClass(Boolean(fieldErrors.date))}
              />
              <FieldError message={fieldErrors.date} />
            </div>
          </div>

          {bankAccounts && bankAccounts.length > 0 && (mode === "bank_transfer" || mode === "online" || mode === "cheque" || mode === "dd" || mode === "upi") && (
            <div className="space-y-1.5">
              <Label htmlFor="bank-account">Target Bank Account</Label>
              <Select value={bankAccountId} onValueChange={setBankAccountId}>
                <SelectTrigger id="bank-account">
                  <SelectValue placeholder="Select target bank account..." />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((ac) => {
                    const bankLabel =
                      ac.bank_name &&
                      ac.name &&
                      ac.bank_name.trim().toLowerCase() !== ac.name.trim().toLowerCase()
                        ? `${ac.name} — ${ac.bank_name}`
                        : ac.name || ac.bank_name;
                    return (
                      <SelectItem key={ac.id} value={ac.id}>
                        {bankLabel} ({ac.account_number})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="payment-note">Note / Remarks</Label>
            <Textarea
              id="payment-note"
              placeholder="e.g. First installment payment"
              value={note}
              maxLength={500}
              onChange={(e) => {
                setNote(e.target.value);
                clearError("note");
              }}
              rows={2.5}
              className={errorInputClass(Boolean(fieldErrors.note))}
            />
            <FieldError message={fieldErrors.note} />
          </div>


        </div>

        <SheetFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={loading}
            className="bg-primary hover:bg-primary-dark text-primary-foreground font-semibold"
          >
            {loading ? "Recording..." : "Record Payment"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
