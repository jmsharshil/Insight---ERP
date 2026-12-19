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
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { AlertCircle, Building2, Clock } from "lucide-react";

const MAX_SLIP_SIZE_BYTES = 5 * 1024 * 1024;

type VerifyField =
  | "status"
  | "payerBankName"
  | "chequeNumber"
  | "nameOnCheque"
  | "chequeDate"
  | "depositedAmount"
  | "depositBankAccount"
  | "depositSlip"
  | "bounceReason"
  | "note";

function getBankAccountDisplay(b: any) {
  const title = b.name || b.bank_name || "Bank Account";
  const showBankSubtitle =
    Boolean(b.bank_name) &&
    Boolean(b.name) &&
    b.bank_name.trim().toLowerCase() !== b.name.trim().toLowerCase();
  const hasLimit =
    typeof b.has_limit === "boolean"
      ? b.has_limit
      : b.remaining_capacity !== null && b.remaining_capacity !== undefined;
  const remainingCap =
    hasLimit && b.remaining_capacity !== null && b.remaining_capacity !== undefined
      ? Number(b.remaining_capacity)
      : null;

  return {
    title,
    bankSubtitle: showBankSubtitle ? b.bank_name : null,
    hasLimit,
    remainingCap,
  };
}

function BankCapacityBadge({
  remainingCap,
  labelPrefix = "",
}: {
  remainingCap: number | null;
  labelPrefix?: string;
}) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold border whitespace-nowrap",
        remainingCap !== null
          ? remainingCap > 0
            ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/25"
            : "bg-red-500/10 text-red-600 border-red-500/25"
          : "bg-muted/80 text-muted-foreground border-border"
      )}
    >
      {remainingCap !== null
        ? `${labelPrefix}${formatCurrency(remainingCap)}${labelPrefix ? "" : " left"}`
        : "Unlimited"}
    </span>
  );
}

interface VerifyPaymentDialogProps {
  open: boolean;
  onClose: () => void;
  payment: any;
  onSubmit: (payload: Record<string, any> | FormData) => void;
  loading: boolean;
  userRole?: string;
  bankAccounts?: any[];
  initialAction?: string;
}

const ACTION_LABELS: Record<string, string> = {
  received: "Mark Cash as Received",
  approved: "Approve Cash Payment (Final)",
  collected: "Mark Cheque as Collected",
  deposited: "Mark Cheque as Deposited",
  credited: "Mark Cheque as Credited",
  bounced: "Mark Cheque as Bounced",
  verified: "Verify (Approve Payment)",
  rejected: "Reject Payment",
};

const STATUS_BADGE: Record<string, string> = {
  pending_verification: "bg-amber-500/10 text-amber-600 border-amber-500/25",
  approval_pending: "bg-amber-500/10 text-amber-600 border-amber-500/25",
  received: "bg-sky-500/10 text-sky-700 border-sky-500/25",
  approved: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25",
  collected: "bg-indigo-500/10 text-indigo-700 border-indigo-500/25",
  deposited: "bg-purple-500/10 text-purple-700 border-purple-500/25",
  credited: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25",
  bounced: "bg-red-500/10 text-red-600 border-red-500/25",
  verified: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25",
  rejected: "bg-red-500/10 text-red-600 border-red-500/25",
};

export function getAllowedPaymentActions(payment: any, userRole?: string): string[] {
  if (!payment) return [];
  const mode = (payment.payment_mode || "").toLowerCase();
  const curStatus = (payment.status || "").toLowerCase();
  const role = (userRole || "").toLowerCase();

  const isSuperAdmin = role === "super_admin";
  const isAccountant = role === "accountant";
  const isFrontDesk = role === "front_desk";
  const isBranchManager = role === "branch_manager";

  if (mode === "cash") {
    if (curStatus === "approval_pending" || curStatus === "pending_verification") {
      if (isSuperAdmin) return ["approved", "received", "rejected"];
      if (isFrontDesk || isAccountant) return ["received", "rejected"];
      return [];
    }
    if (curStatus === "received") {
      if (isSuperAdmin) return ["approved", "rejected"];
      return [];
    }
    return [];
  }

  if (mode === "cheque") {
    if (curStatus === "approval_pending" || curStatus === "pending_verification") {
      if (isAccountant || isSuperAdmin) return ["collected", "rejected"];
      if (isFrontDesk) return ["collected"];
      return [];
    }
    if (!(isAccountant || isSuperAdmin)) return [];
    if (curStatus === "collected") {
      return ["deposited", "rejected"];
    }
    if (curStatus === "deposited") {
      return ["credited", "bounced"];
    }
    return [];
  }

  // Online / bank_transfer / upi / default
  if (curStatus === "approval_pending" || curStatus === "pending_verification") {
    if (isAccountant || isSuperAdmin || isBranchManager) {
      return ["verified", "rejected"];
    }
  }
  return [];
}

export function VerifyPaymentDialog({
  open,
  onClose,
  payment,
  onSubmit,
  loading,
  userRole,
  bankAccounts = [],
  initialAction,
}: VerifyPaymentDialogProps) {
  const toast = useToast();
  const allowedActions = useMemo(
    () => getAllowedPaymentActions(payment, userRole),
    [payment, userRole],
  );

  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [bounceReason, setBounceReason] = useState("");

  // Cheque deposit fields (used when status === "deposited")
  const [payerBankName, setPayerBankName] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [nameOnCheque, setNameOnCheque] = useState("");
  const [chequeDate, setChequeDate] = useState("");
  const [depositedAmount, setDepositedAmount] = useState("");
  const [depositBankAccount, setDepositBankAccount] = useState("");
  const [depositDate, setDepositDate] = useState("");
  const [depositSlip, setDepositSlip] = useState<File | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<VerifyField>>({});

  const clearError = (field: VerifyField) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const activeBankAccounts = useMemo(
    () =>
      bankAccounts.filter(
        (b) =>
          b.is_active !== false &&
          b.is_available_for_credit !== false &&
          !b.is_limit_reached,
      ),
    [bankAccounts],
  );

  useEffect(() => {
    if (open && payment) {
      const nextAction =
        initialAction && allowedActions.includes(initialAction)
          ? initialAction
          : allowedActions[0] || "";
      setStatus(nextAction);
      setNote("");
      setBounceReason("");
      setPayerBankName(payment.payer_bank_name || "");
      setChequeNumber(payment.cheque_number || payment.transaction_ref || "");
      setNameOnCheque(payment.name_on_cheque || payment.student_name || "");
      setChequeDate(payment.cheque_date || payment.payment_date || "");
      setDepositedAmount(
        payment.deposited_amount
          ? String(payment.deposited_amount)
          : payment.amount
            ? String(payment.amount)
            : "",
      );
      setDepositBankAccount(
        payment.deposit_bank_account ? String(payment.deposit_bank_account) : "",
      );
      setDepositDate(
        payment.deposit_date || new Date().toISOString().split("T")[0],
      );
      setDepositSlip(null);
      setFieldErrors({});
    }
  }, [open, payment, initialAction, allowedActions]);

  if (!payment) return null;

  const isCashWaitingSuperAdmin =
    (payment.payment_mode || "").toLowerCase() === "cash" &&
    (payment.status || "").toLowerCase() === "received" &&
    userRole !== "super_admin";

  const isReadOnly = allowedActions.length === 0;
  const isDepositing = status === "deposited";
  const isBouncing = status === "bounced";
  const isRejecting = status === "rejected";

  const handleConfirm = () => {
    if (isReadOnly) return;

    const slipErr =
      isDepositing && depositSlip && depositSlip.size > MAX_SLIP_SIZE_BYTES
        ? "Deposit slip must be 5 MB or smaller."
        : undefined;

    const errors = cleanErrors<VerifyField>({
      status: validateRequired(status, "Action"),
      payerBankName: isDepositing ? validateRequired(payerBankName, "Payer bank name") : undefined,
      chequeNumber: isDepositing ? validateRequired(chequeNumber, "Cheque number") : undefined,
      nameOnCheque: isDepositing ? validateRequired(nameOnCheque, "Name on cheque") : undefined,
      chequeDate: isDepositing ? validateRequired(chequeDate, "Cheque date") : undefined,
      depositedAmount: isDepositing
        ? validatePositiveNumber(depositedAmount, true, "Deposited amount")
        : undefined,
      depositBankAccount: isDepositing
        ? validateRequired(depositBankAccount, "Deposit bank account")
        : undefined,
      depositSlip: slipErr,
      bounceReason: isBouncing ? validateRequired(bounceReason, "Bounce reason") : undefined,
      note: isRejecting ? validateRequired(note, "Rejection reason") : undefined,
    });

    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the errors before submitting.");
      return;
    }

    setFieldErrors({});

    if (isDepositing) {
      if (depositSlip) {
        const fd = new FormData();
        fd.append("status", "deposited");
        fd.append("payer_bank_name", payerBankName.trim());
        fd.append("cheque_number", chequeNumber.trim());
        fd.append("name_on_cheque", nameOnCheque.trim());
        fd.append("cheque_date", chequeDate);
        fd.append("deposited_amount", depositedAmount);
        fd.append("deposit_bank_account", depositBankAccount);
        if (depositDate) fd.append("deposit_date", depositDate);
        fd.append("deposit_slip", depositSlip);
        if (note.trim()) fd.append("note", note.trim());
        onSubmit(fd);
      } else {
        onSubmit({
          status: "deposited",
          payer_bank_name: payerBankName.trim(),
          cheque_number: chequeNumber.trim(),
          name_on_cheque: nameOnCheque.trim(),
          cheque_date: chequeDate,
          deposited_amount: depositedAmount,
          deposit_bank_account: depositBankAccount,
          ...(depositDate ? { deposit_date: depositDate } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        });
      }
      return;
    }

    if (isBouncing) {
      onSubmit({
        status: "bounced",
        bounce_reason: bounceReason.trim(),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      return;
    }

    onSubmit({
      status,
      note: note.trim(),
    });
  };

  const selectedBank = activeBankAccounts.find(
    (b) => String(b.id) === String(depositBankAccount),
  );

  const submitButtonClass =
    status === "rejected" || status === "bounced"
      ? "bg-destructive hover:bg-destructive/90 text-white"
      : status === "approved" || status === "credited" || status === "verified"
        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
        : "bg-primary hover:bg-primary/90 text-primary-foreground";

  return (
    <Sheet open={open} onOpenChange={(o) => !o && !loading && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">
            {isReadOnly ? "Payment Details" : "Update Payment Status"}
          </SheetTitle>
          <SheetDescription>
            {isReadOnly
              ? `Viewing details for this ${(payment.status_display || payment.status || "").replace(/_/g, " ")} payment.`
              : `Manage ${(payment.payment_mode_display || payment.payment_mode || "").toUpperCase()} payment (${payment.receipt_number || "No Receipt"}).`}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-3 text-sm">
          {/* Current Status Banner */}
          <div className="flex justify-between items-center bg-muted/40 p-3 rounded-xl border border-border">
            <span className="text-xs text-muted-foreground font-medium">Current Status</span>
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize",
                STATUS_BADGE[payment.status] ||
                  "bg-muted text-muted-foreground border-muted-foreground/20",
              )}
            >
              {payment.status_display || payment.status?.replace(/_/g, " ")}
            </span>
          </div>

          {isCashWaitingSuperAdmin && (
            <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-800">
              <Clock className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                Cash has been marked as <strong>Received</strong>. Pending final approval by Super Admin.
              </span>
            </div>
          )}

          {/* Payment Summary Card */}
          <div className="grid grid-cols-2 gap-3 bg-muted/30 p-3.5 rounded-xl border border-border">
            <div>
              <span className="text-xs text-muted-foreground block">Receipt Number</span>
              <span className="font-mono font-semibold text-foreground">{payment.receipt_number || "—"}</span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Amount</span>
              <span className="font-bold text-primary">{formatCurrency(Number(payment.amount || 0))}</span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Payment Mode</span>
              <span className="capitalize font-medium text-foreground">
                {payment.payment_mode_display || payment.payment_mode?.replace(/_/g, " ") || "—"}
              </span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Transaction Ref</span>
              <span className="font-mono font-medium text-foreground">{payment.transaction_ref || "—"}</span>
            </div>

            {/* Existing Cheque Details */}
            {payment.payment_mode === "cheque" &&
              (payment.cheque_number ||
                payment.payer_bank_name ||
                payment.deposit_bank_account_name ||
                payment.bounce_reason) && (
                <div className="col-span-2 mt-1 pt-2 border-t border-border/50 grid grid-cols-2 gap-2 text-xs">
                  {payment.cheque_number && (
                    <div>
                      <span className="text-muted-foreground block">Cheque Number</span>
                      <span className="font-mono font-semibold">{payment.cheque_number}</span>
                    </div>
                  )}
                  {payment.payer_bank_name && (
                    <div>
                      <span className="text-muted-foreground block">Payer Bank</span>
                      <span className="font-medium">{payment.payer_bank_name}</span>
                    </div>
                  )}
                  {payment.name_on_cheque && (
                    <div>
                      <span className="text-muted-foreground block">Name on Cheque</span>
                      <span className="font-medium">{payment.name_on_cheque}</span>
                    </div>
                  )}
                  {payment.cheque_date && (
                    <div>
                      <span className="text-muted-foreground block">Cheque Date</span>
                      <span className="font-medium">{formatDate(payment.cheque_date)}</span>
                    </div>
                  )}
                  {payment.deposit_bank_account_name && (
                    <div className="col-span-2">
                      <span className="text-muted-foreground block">Deposit Bank Account</span>
                      <span className="font-medium">{payment.deposit_bank_account_name}</span>
                    </div>
                  )}
                  {payment.deposit_date && (
                    <div>
                      <span className="text-muted-foreground block">Deposit Date</span>
                      <span className="font-medium">{formatDate(payment.deposit_date)}</span>
                    </div>
                  )}
                  {payment.deposited_amount && (
                    <div>
                      <span className="text-muted-foreground block">Deposited Amount</span>
                      <span className="font-mono font-semibold">{formatCurrency(Number(payment.deposited_amount))}</span>
                    </div>
                  )}
                </div>
              )}

            <div className="col-span-2 mt-1">
              <span className="text-xs text-muted-foreground block">Note</span>
              <p className="text-xs italic bg-background p-2 rounded border mt-0.5 text-muted-foreground">
                {payment.note || "No note provided."}
              </p>
            </div>
            {payment.remarks && (
              <div className="col-span-2">
                <span className="text-xs text-muted-foreground block">Remarks</span>
                <p className="text-xs bg-background p-2 rounded border mt-0.5 text-foreground">
                  {payment.remarks}
                </p>
              </div>
            )}
            {(payment.bounce_reason || payment.rejection_reason) && (
              <div className="col-span-2">
                <span className="text-xs text-red-600 font-medium block">
                  {payment.bounce_reason ? "Bounce Reason" : "Rejection Reason"}
                </span>
                <p className="text-xs bg-red-50 text-red-700 p-2 rounded border border-red-200 mt-0.5">
                  {payment.bounce_reason || payment.rejection_reason}
                </p>
              </div>
            )}
            {(payment.payment_proof_url ||
              payment.payment_proof ||
              payment.payment_document ||
              payment.deposit_slip_url) && (
              <div className="col-span-2 flex flex-wrap gap-2.5 pt-2 border-t border-border/50 mt-1">
                {(payment.payment_proof_url || payment.payment_proof) && (
                  <a
                    href={payment.payment_proof_url || payment.payment_proof}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-primary hover:underline bg-background px-2.5 py-1 rounded border"
                  >
                    View Payment Proof
                  </a>
                )}
                {payment.deposit_slip_url && (
                  <a
                    href={payment.deposit_slip_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-primary hover:underline bg-background px-2.5 py-1 rounded border"
                  >
                    View Deposit Slip
                  </a>
                )}
                {payment.payment_document && (
                  <a
                    href={payment.payment_document}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-medium text-primary hover:underline bg-background px-2.5 py-1 rounded border"
                  >
                    View Receipt / Document
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Action Controls */}
          {!isReadOnly && (
            <div className="space-y-4 pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="verify-status">Next Stage / Action *</Label>
                <Select
                  value={status}
                  onValueChange={(val) => {
                    setStatus(val);
                    setFieldErrors({});
                  }}
                >
                  <SelectTrigger id="verify-status" className={errorInputClass(Boolean(fieldErrors.status))}>
                    <SelectValue placeholder="Select action" />
                  </SelectTrigger>
                  <SelectContent>
                    {allowedActions.map((act) => (
                      <SelectItem key={act} value={act}>
                        {ACTION_LABELS[act] || act}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError message={fieldErrors.status} />
              </div>

              {/* Cheque Deposit Details Form */}
              {isDepositing && (
                <div className="space-y-3 rounded-xl border border-purple-200 bg-purple-50/40 p-3.5">
                  <div className="text-xs font-semibold text-purple-900 uppercase tracking-wide">
                    Cheque Deposit Details
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Payer Bank Name *</Label>
                      <Input
                        placeholder="e.g. ICICI Bank"
                        value={payerBankName}
                        maxLength={120}
                        onChange={(e) => {
                          setPayerBankName(e.target.value);
                          clearError("payerBankName");
                        }}
                        className={errorInputClass(Boolean(fieldErrors.payerBankName), "h-9 text-xs bg-background")}
                      />
                      <FieldError message={fieldErrors.payerBankName} />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Cheque Number *</Label>
                      <Input
                        placeholder="e.g. CHQ-456789"
                        value={chequeNumber}
                        maxLength={50}
                        onChange={(e) => {
                          setChequeNumber(e.target.value);
                          clearError("chequeNumber");
                        }}
                        className={errorInputClass(Boolean(fieldErrors.chequeNumber), "h-9 text-xs font-mono bg-background")}
                      />
                      <FieldError message={fieldErrors.chequeNumber} />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Name on Cheque *</Label>
                      <Input
                        placeholder="Drawer / Account holder name"
                        value={nameOnCheque}
                        maxLength={120}
                        onChange={(e) => {
                          setNameOnCheque(e.target.value);
                          clearError("nameOnCheque");
                        }}
                        className={errorInputClass(Boolean(fieldErrors.nameOnCheque), "h-9 text-xs bg-background")}
                      />
                      <FieldError message={fieldErrors.nameOnCheque} />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Cheque Date *</Label>
                      <Input
                        type="date"
                        value={chequeDate}
                        onChange={(e) => {
                          setChequeDate(e.target.value);
                          clearError("chequeDate");
                        }}
                        className={errorInputClass(Boolean(fieldErrors.chequeDate), "h-9 text-xs bg-background")}
                      />
                      <FieldError message={fieldErrors.chequeDate} />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Deposited Amount (₹) *</Label>
                      <Input
                        type="text"
                        inputMode="decimal"
                        placeholder="20000.00"
                        value={depositedAmount}
                        onChange={(e) => {
                          setDepositedAmount(sanitizeDecimal(e.target.value));
                          clearError("depositedAmount");
                        }}
                        className={errorInputClass(Boolean(fieldErrors.depositedAmount), "h-9 text-xs font-mono bg-background")}
                      />
                      <FieldError message={fieldErrors.depositedAmount} />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs">Deposit Date</Label>
                      <Input
                        type="date"
                        value={depositDate}
                        onChange={(e) => setDepositDate(e.target.value)}
                        className="h-9 text-xs bg-background"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <Label className="text-xs">Deposit Bank Account *</Label>
                      <Select
                        value={depositBankAccount}
                        onValueChange={(val) => {
                          setDepositBankAccount(val);
                          clearError("depositBankAccount");
                        }}
                      >
                        <SelectTrigger
                          className={errorInputClass(
                            Boolean(fieldErrors.depositBankAccount),
                            "h-10 text-xs bg-background [&>span]:flex [&>span]:items-center [&>span]:w-full [&>span]:min-w-0",
                          )}
                        >
                          <SelectValue placeholder="Select active bank account">
                            {selectedBank ? (() => {
                              const info = getBankAccountDisplay(selectedBank);
                              return (
                                <span className="flex items-center justify-between gap-2 w-full min-w-0 pr-1.5">
                                  <span className="flex items-center gap-1.5 min-w-0 truncate">
                                    <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                    <span className="font-medium text-foreground truncate">
                                      {info.title}
                                    </span>
                                    <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                                      ({selectedBank.account_number})
                                    </span>
                                  </span>
                                  <BankCapacityBadge remainingCap={info.remainingCap} />
                                </span>
                              );
                            })() : null}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)]">
                          {activeBankAccounts.length === 0 ? (
                            <div className="px-3 py-3 text-xs text-muted-foreground text-center">
                              No active bank accounts with available capacity.
                            </div>
                          ) : (
                            activeBankAccounts.map((b) => {
                              const info = getBankAccountDisplay(b);
                              return (
                                <SelectItem
                                  key={String(b.id)}
                                  value={String(b.id)}
                                  className="py-2 pl-2.5 pr-8 cursor-pointer [&>span:last-child]:w-full [&>span:last-child]:block border-b border-border/40 last:border-b-0"
                                >
                                  <div className="flex flex-col gap-1 w-full min-w-0">
                                    <div className="flex items-start justify-between gap-2 w-full">
                                      <span className="text-xs font-semibold text-foreground leading-snug whitespace-normal break-words">
                                        {info.title}
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                      <span className="flex items-center gap-1.5 text-muted-foreground min-w-0">
                                        {info.bankSubtitle && (
                                          <span className="truncate">{info.bankSubtitle} ·</span>
                                        )}
                                        <span className="font-mono text-foreground/80 bg-muted/70 px-1.5 py-0.5 rounded">
                                          {b.account_number}
                                        </span>
                                      </span>
                                      <BankCapacityBadge
                                        remainingCap={info.remainingCap}
                                        labelPrefix="Cap left: "
                                      />
                                    </div>
                                  </div>
                                </SelectItem>
                              );
                            })
                          )}
                        </SelectContent>
                      </Select>
                      {selectedBank &&
                        selectedBank.remaining_capacity !== null &&
                        selectedBank.remaining_capacity !== undefined &&
                        Number(depositedAmount) > Number(selectedBank.remaining_capacity) && (
                          <div className="flex items-center gap-1.5 text-[11px] text-amber-700 pt-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Deposited amount exceeds current remaining capacity (
                              {formatCurrency(Number(selectedBank.remaining_capacity))}).
                            </span>
                          </div>
                        )}
                      <FieldError message={fieldErrors.depositBankAccount} />
                    </div>

                    <div className="sm:col-span-2 space-y-1">
                      <Label className="text-xs">Deposit Slip (Optional)</Label>
                      <Input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          if (file && file.size > MAX_SLIP_SIZE_BYTES) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              depositSlip: "Deposit slip must be 5 MB or smaller.",
                            }));
                            setDepositSlip(null);
                            e.target.value = "";
                            return;
                          }
                          setDepositSlip(file);
                          clearError("depositSlip");
                        }}
                        className={errorInputClass(Boolean(fieldErrors.depositSlip), "h-9 text-xs bg-background file:mr-2 file:text-xs")}
                      />
                      <FieldError message={fieldErrors.depositSlip} />
                    </div>
                  </div>
                </div>
              )}

              {/* Bounce Reason Field */}
              {isBouncing && (
                <div className="space-y-1.5">
                  <Label htmlFor="bounce-reason">Bounce Reason *</Label>
                  <Input
                    id="bounce-reason"
                    placeholder="e.g. Insufficient funds / Signature mismatch"
                    value={bounceReason}
                    maxLength={300}
                    onChange={(e) => {
                      setBounceReason(e.target.value);
                      clearError("bounceReason");
                    }}
                    className={errorInputClass(Boolean(fieldErrors.bounceReason))}
                  />
                  <FieldError message={fieldErrors.bounceReason} />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="verify-note">
                  Note / Comment {isRejecting ? "*" : "(Optional)"}
                </Label>
                <Textarea
                  id="verify-note"
                  placeholder={
                    isRejecting
                      ? "Reason for rejection..."
                      : isBouncing
                        ? "e.g. Returned by bank"
                        : isDepositing
                          ? "e.g. Deposited at HDFC CG Road branch"
                          : "Optional remarks..."
                  }
                  value={note}
                  maxLength={500}
                  onChange={(e) => {
                    setNote(e.target.value);
                    clearError("note");
                  }}
                  rows={2}
                  className={errorInputClass(Boolean(fieldErrors.note))}
                />
                <FieldError message={fieldErrors.note} />
              </div>
            </div>
          )}
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            {isReadOnly ? "Close" : "Cancel"}
          </Button>
          {!isReadOnly && (
            <Button
              onClick={handleConfirm}
              disabled={loading}
              className={submitButtonClass}
            >
              {loading ? "Processing..." : ACTION_LABELS[status] || "Submit"}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
