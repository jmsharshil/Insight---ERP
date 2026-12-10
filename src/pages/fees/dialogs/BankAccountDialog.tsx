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
import { cn, formatCurrency, formatDate } from "@/lib/utils";

interface BankAccountDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: Record<string, any>) => void;
  account: any | null;
  loading: boolean;
  detailLoading?: boolean;
  fieldErrors?: Record<string, string[] | string>;
}

function getFieldError(
  fieldErrors: Record<string, string[] | string> | undefined,
  key: string
): string | null {
  if (!fieldErrors) return null;
  const val = fieldErrors[key];
  if (!val) return null;
  return Array.isArray(val) ? val[0] || null : String(val);
}

export function BankAccountDialog({
  open,
  onClose,
  onSubmit,
  account,
  loading,
  detailLoading = false,
  fieldErrors,
}: BankAccountDialogProps) {
  const toast = useToast();
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [branchName, setBranchName] = useState("");
  const [mId, setMId] = useState("");
  const [razorpayAccountId, setRazorpayAccountId] = useState("");
  const [hasLimit, setHasLimit] = useState(false);
  const [maxPaymentAmount, setMaxPaymentAmount] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setLocalError(null);
      setBankName(account?.bank_name || "");
      setAccountName(account?.name || "");
      setAccountNumber(account?.account_number || "");
      setIfscCode(account?.ifsc_code || "");
      setBranchName(account?.branch_name || "");
      setMId(account?.m_id || "");
      setRazorpayAccountId(account?.razorpay_account_id || "");

      const initialHasLimit =
        typeof account?.has_limit === "boolean"
          ? account.has_limit
          : account?.max_payment_amount !== undefined && account?.max_payment_amount !== null;

      setHasLimit(initialHasLimit);
      setMaxPaymentAmount(
        initialHasLimit &&
          account?.max_payment_amount !== undefined &&
          account?.max_payment_amount !== null
          ? String(account.max_payment_amount)
          : ""
      );
      setIsActive(account ? account.is_active !== false : true);
    }
  }, [open, account]);

  const handleSave = () => {
    setLocalError(null);
    const trimmedName = accountName.trim();
    const trimmedBank = bankName.trim();
    const trimmedNumber = accountNumber.trim();
    const trimmedIfsc = ifscCode.trim().toUpperCase();

    if (!trimmedName || !trimmedBank || !trimmedNumber || !trimmedIfsc) {
      const msg = "Please fill in Account Name, Bank Name, Account Number, and IFSC Code.";
      setLocalError(msg);
      toast.error(msg);
      return;
    }

    if (hasLimit) {
      const parsedAmount = Number(maxPaymentAmount);
      if (!maxPaymentAmount.trim() || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
        const msg = "Max payment amount is required and must be greater than 0 when limit is enabled.";
        setLocalError(msg);
        toast.error(msg);
        return;
      }
    }

    const payload: Record<string, any> = {
      name: trimmedName,
      bank_name: trimmedBank,
      account_number: trimmedNumber,
      ifsc_code: trimmedIfsc,
      branch_name: branchName.trim() || undefined,
      m_id: mId.trim() || null,
      razorpay_account_id: razorpayAccountId.trim() || null,
      is_active: isActive,
      has_limit: hasLimit,
    };

    if (hasLimit) {
      payload.max_payment_amount = maxPaymentAmount.trim();
    }

    onSubmit(payload);
  };

  const isUnlimited = !account?.has_limit && (account?.remaining_capacity === null || account?.remaining_capacity === undefined);
  const nameErr = getFieldError(fieldErrors, "name");
  const bankNameErr = getFieldError(fieldErrors, "bank_name");
  const accountNumberErr = getFieldError(fieldErrors, "account_number");
  const ifscErr = getFieldError(fieldErrors, "ifsc_code");
  const maxPaymentErr = getFieldError(fieldErrors, "max_payment_amount");

  return (
    <Sheet open={open} onOpenChange={(o) => !o && !loading && onClose()}>
      <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading">
            {account ? "Edit Bank Account" : "Add Bank Account"}
          </SheetTitle>
          <SheetDescription>
            {account
              ? "Update configuration, capacity limits, and status for this bank account."
              : "Register a bank account to map student fee payments and cheque deposits."}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-3">
          {localError && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
              {localError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5 text-sm">
              <Label htmlFor="account-name">Account Name / Label *</Label>
              <Input
                id="account-name"
                placeholder="e.g. Insight HDFC Account 1"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
              />
              {nameErr && <p className="text-xs text-destructive">{nameErr}</p>}
            </div>

            <div className="space-y-1.5 text-sm">
              <Label htmlFor="bank-name">Bank Name *</Label>
              <Input
                id="bank-name"
                placeholder="e.g. HDFC Bank"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
              />
              {bankNameErr && <p className="text-xs text-destructive">{bankNameErr}</p>}
            </div>

            <div className="space-y-1.5 text-sm">
              <Label htmlFor="account-number">Account Number *</Label>
              <Input
                id="account-number"
                placeholder="e.g. 50200012345678"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
              />
              {accountNumberErr && <p className="text-xs text-destructive">{accountNumberErr}</p>}
            </div>

            <div className="space-y-1.5 text-sm">
              <Label htmlFor="ifsc-code">IFSC Code *</Label>
              <Input
                id="ifsc-code"
                placeholder="e.g. HDFC0000123"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                className="uppercase font-mono"
              />
              {ifscErr && <p className="text-xs text-destructive">{ifscErr}</p>}
            </div>

            <div className="space-y-1.5 text-sm">
              <Label htmlFor="branch-name">Branch Name</Label>
              <Input
                id="branch-name"
                placeholder="e.g. CG Road"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 text-sm">
              <Label htmlFor="m-id">Merchant / UPI ID (m_id)</Label>
              <Input
                id="m-id"
                placeholder="e.g. insight@hdfcbank"
                value={mId}
                onChange={(e) => setMId(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5 text-sm">
            <Label htmlFor="razorpay-account-id">Razorpay Account ID</Label>
            <Input
              id="razorpay-account-id"
              placeholder="Optional Razorpay route/linked account ID"
              value={razorpayAccountId}
              onChange={(e) => setRazorpayAccountId(e.target.value)}
            />
          </div>

          {/* Credit / Payment Limit Configuration */}
          <div className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-3">
            <div className="flex items-start gap-2.5">
              <input
                id="account-has-limit"
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                checked={hasLimit}
                onChange={(e) => {
                  const next = e.target.checked;
                  setHasLimit(next);
                  if (!next) {
                    setMaxPaymentAmount("");
                  }
                }}
              />
              <div className="space-y-0.5">
                <Label htmlFor="account-has-limit" className="cursor-pointer font-medium text-sm">
                  Enable Payment Capacity Limit
                </Label>
                <p className="text-xs text-muted-foreground">
                  {hasLimit
                    ? "Track remaining credit capacity against a maximum payment amount."
                    : "Unlimited capacity. Disabling clears max payment amount and remaining capacity."}
                </p>
              </div>
            </div>

            {hasLimit && (
              <div className="space-y-1.5 text-sm">
                <Label htmlFor="max-payment-amount">Max Payment Amount (₹) *</Label>
                <Input
                  id="max-payment-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 2000000.00"
                  value={maxPaymentAmount}
                  onChange={(e) => setMaxPaymentAmount(e.target.value)}
                />
                {maxPaymentErr && <p className="text-xs text-destructive">{maxPaymentErr}</p>}
              </div>
            )}
          </div>

          {/* Live Account Capacity Summary (Edit Mode) */}
          {account && (
            <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">Live Capacity & Status</span>
                <div className="flex items-center gap-1.5">
                  {detailLoading && (
                    <span className="text-[11px] text-muted-foreground">Refreshing...</span>
                  )}
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-medium border",
                      account.is_available_for_credit !== false
                        ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/25"
                        : "bg-red-500/10 text-red-600 border-red-500/25"
                    )}
                  >
                    {account.is_limit_reached
                      ? "Limit Reached"
                      : account.is_available_for_credit !== false
                        ? "Available for Credit"
                        : "Unavailable"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <span className="text-muted-foreground block">Cycle Credited</span>
                  <span className="font-mono font-semibold text-foreground">
                    {formatCurrency(Number(account.credited_amount || 0))}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Total Credited</span>
                  <span className="font-mono font-semibold text-foreground">
                    {formatCurrency(Number(account.total_credited_amount ?? account.credited_amount ?? 0))}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Remaining Capacity</span>
                  <span
                    className={cn(
                      "font-mono font-semibold",
                      isUnlimited
                        ? "text-muted-foreground"
                        : Number(account.remaining_capacity) > 0
                          ? "text-emerald-700"
                          : "text-red-600"
                    )}
                  >
                    {!isUnlimited &&
                    account.remaining_capacity !== null &&
                    account.remaining_capacity !== undefined
                      ? formatCurrency(Number(account.remaining_capacity))
                      : "N/A"}
                  </span>
                </div>
              </div>

              {account.last_reset_at && (
                <div className="pt-1 border-t border-border/60 text-[11px] text-muted-foreground">
                  Last Cycle Reset: <span className="font-medium text-foreground">{formatDate(account.last_reset_at)}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 pt-1 text-sm">
            <input
              id="account-active"
              type="checkbox"
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            <Label htmlFor="account-active" className="cursor-pointer">
              Active and accepting payments
            </Label>
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={
              loading ||
              !bankName.trim() ||
              !accountName.trim() ||
              !accountNumber.trim() ||
              !ifscCode.trim()
            }
            className="bg-primary hover:bg-primary-dark text-primary-foreground font-semibold"
          >
            {loading ? "Saving..." : account ? "Update Account" : "Save Account"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
