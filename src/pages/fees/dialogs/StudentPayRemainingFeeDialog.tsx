import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Building2,
  Banknote,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Upload,
  ArrowRight,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/hooks/useToast";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import {
  type FieldErrors,
  validateRequired,
  cleanErrors,
  hasErrors,
  firstError,
} from "@/utils/formValidation";
import { feesActions } from "@/redux/actions";
import { API } from "@/service/api";

type PaymentMethodType = "online" | "cheque" | "cash";
type RemainingFeeField = "transactionRef" | "proofFile" | "paymentNote";

const MAX_PROOF_SIZE_BYTES = 5 * 1024 * 1024;

interface StudentPayRemainingFeeDialogProps {
  open: boolean;
  onClose: () => void;
  amountDue: number;
  remainingFeeOptions?: any;
  bankAccounts?: any[];
  onSuccess: () => void;
}

export function StudentPayRemainingFeeDialog({
  open,
  onClose,
  amountDue,
  remainingFeeOptions,
  bankAccounts = [],
  onSuccess,
}: StudentPayRemainingFeeDialogProps) {
  const dispatch = useDispatch<any>();
  const toast = useToast();

  const [method, setMethod] = useState<PaymentMethodType>("online");
  const [transactionRef, setTransactionRef] = useState("");
  const [paymentNote, setPaymentNote] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<RemainingFeeField>>({});

  const clearError = (field: RemainingFeeField) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  useEffect(() => {
    if (open) {
      setFieldErrors({});
    }
  }, [open]);

  // Reset form when dialog opens/closes
  const handleDialogClose = () => {
    if (loading) return;
    setGeneratedLink(null);
    setTransactionRef("");
    setPaymentNote("");
    setProofFile(null);
    setMethod("online");
    setFieldErrors({});
    onClose();
  };

  const handleCopyLink = () => {
    if (!generatedLink) return;
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    toast.success("Payment link copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (method === "online") {
      // Case 1: Online Full Payment via Razorpay
      setLoading(true);
      dispatch({
        type: feesActions.PAY_MY_FEES,
        method: "POST",
        endPoint: API.FEES.MY_FEES,
        body: {
          payment_type: "full_payment",
          payment_choice: "online",
        },
        auth: true,
        setLoading: (l: boolean) => setLoading(l),
        getResponse: (res: any) => {
          setLoading(false);
          const link =
            res?.data?.payment_link_url ||
            res?.payment_link_url ||
            res?.data?.short_url ||
            res?.short_url;
          if (link) {
            setGeneratedLink(link);
            window.open(link, "_blank");
            toast.success("Razorpay payment link opened in a new tab!");
          } else {
            toast.success(res?.message || "Online payment initiated.");
            onSuccess();
            handleDialogClose();
          }
        },
        getError: (err: any) => {
          setLoading(false);
          const msg =
            err?.response?.data?.message ||
            err?.response?.data?.error ||
            err?.message ||
            "Failed to initiate online payment";
          toast.error(msg);
        },
      });
      return;
    }

    // Case 2: Cheque / Cash Full Payment (multipart/form-data)
    let proofErr: string | undefined;
    if (method === "cheque" && !proofFile) {
      proofErr = "Please upload a photo or document proof of the cheque.";
    } else if (proofFile && proofFile.size > MAX_PROOF_SIZE_BYTES) {
      proofErr = "Payment proof file must be 5 MB or smaller.";
    }

    const errors = cleanErrors<RemainingFeeField>({
      transactionRef: validateRequired(
        transactionRef,
        method === "cheque" ? "Cheque number" : "Cash receipt reference"
      ),
      proofFile: proofErr,
    });

    if (hasErrors(errors)) {
      setFieldErrors(errors);
      toast.error(firstError(errors) || "Please fix the errors before submitting.");
      return;
    }

    setFieldErrors({});
    const formData = new FormData();
    formData.append("payment_type", "full_payment");
    formData.append("payment_choice", method);
    formData.append("transaction_ref", transactionRef.trim());
    if (proofFile) {
      formData.append("payment_proof", proofFile);
    }
    if (paymentNote.trim()) {
      formData.append("payment_note", paymentNote.trim());
    }

    setLoading(true);
    dispatch({
      type: feesActions.PAY_MY_FEES,
      method: "POST",
      endPoint: API.FEES.MY_FEES,
      body: formData,
      auth: true,
      setLoading: (l: boolean) => setLoading(l),
      getResponse: (res: any) => {
        setLoading(false);
        toast.success(
          res?.message ||
            `Remaining fee payment proof for ${method === "cheque" ? "Cheque" : "Cash"} submitted successfully!`
        );
        onSuccess();
        handleDialogClose();
      },
      getError: (err: any) => {
        setLoading(false);
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Failed to submit payment proof";
        toast.error(msg);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleDialogClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="font-heading text-lg">
              Pay Remaining Balance
            </DialogTitle>
            <Badge variant="outline" className="text-xs px-2.5 py-0.5 border-primary/30 text-primary font-semibold">
              Due: {formatCurrency(amountDue)}
            </Badge>
          </div>
          <DialogDescription className="text-xs">
            Complete your remaining fee payment online or submit offline payment proof.
          </DialogDescription>
        </DialogHeader>

        {/* Generated Razorpay Link Card */}
        {generatedLink ? (
          <div className="space-y-4 py-3">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Payment Link Generated Successfully!</span>
              </div>
              <p className="text-xs text-emerald-900/80 leading-relaxed">
                Click below to complete your payment on Razorpay. Once processed, our system automatically verifies the payment, marks your fees as fully paid, and delivers your official receipt.
              </p>
              <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-lg p-2 font-mono text-xs text-slate-700 break-all">
                <span className="truncate flex-1">{generatedLink}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyLink}
                  className="h-7 px-2 shrink-0 text-xs"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </Button>
              </div>
              <div className="pt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  onClick={() => window.open(generatedLink, "_blank")}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" /> Open Razorpay Checkout
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onSuccess();
                    handleDialogClose();
                  }}
                  className="text-xs"
                >
                  I Have Completed Payment
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {/* Payment Method Selector Grid */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-foreground">
                Select Payment Mode / Route
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {/* 1. Online Razorpay */}
                <button
                  type="button"
                  onClick={() => {
                    setMethod("online");
                    setFieldErrors({});
                  }}
                  className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    method === "online"
                      ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                      : "border-border hover:bg-muted/40"
                  }`}
                >
                  <CreditCard className={`w-4 h-4 ${method === "online" ? "text-primary" : "text-muted-foreground"}`} />
                  <div className="mt-2">
                    <div className="text-xs font-semibold text-foreground">Online</div>
                    <div className="text-[10px] text-muted-foreground">Razorpay / UPI / Card</div>
                  </div>
                </button>

                {/* 2. Cheque */}
                <button
                  type="button"
                  onClick={() => {
                    setMethod("cheque");
                    setFieldErrors({});
                  }}
                  className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    method === "cheque"
                      ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                      : "border-border hover:bg-muted/40"
                  }`}
                >
                  <Building2 className={`w-4 h-4 ${method === "cheque" ? "text-primary" : "text-muted-foreground"}`} />
                  <div className="mt-2">
                    <div className="text-xs font-semibold text-foreground">Cheque</div>
                    <div className="text-[10px] text-muted-foreground">Upload Proof</div>
                  </div>
                </button>

                {/* 3. Cash */}
                <button
                  type="button"
                  onClick={() => {
                    setMethod("cash");
                    setFieldErrors({});
                  }}
                  className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                    method === "cash"
                      ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                      : "border-border hover:bg-muted/40"
                  }`}
                >
                  <Banknote className={`w-4 h-4 ${method === "cash" ? "text-primary" : "text-muted-foreground"}`} />
                  <div className="mt-2">
                    <div className="text-xs font-semibold text-foreground">Cash</div>
                    <div className="text-[10px] text-muted-foreground">Branch Desk Ref</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Dynamic Content Based on Selected Method */}
            {method === "online" && (
              <div className="rounded-xl bg-blue-50/70 border border-blue-200/70 p-4 space-y-2 text-xs text-blue-950">
                <div className="flex items-center gap-2 font-semibold">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>Instant Online Payment (Razorpay)</span>
                </div>
                <p className="text-blue-900/80 leading-relaxed text-[11px]">
                  You will be securely redirected to Razorpay to pay <strong>{formatCurrency(amountDue)}</strong> via UPI, NetBanking, Credit/Debit Card. No manual verification required.
                </p>
                <div className="pt-1 flex items-center justify-between text-xs font-medium">
                  <span className="text-blue-900">Amount Payable Now:</span>
                  <span className="font-mono text-base font-bold text-blue-950">{formatCurrency(amountDue)}</span>
                </div>
              </div>
            )}

            {(method === "cheque" || method === "cash") && (
              <div className="space-y-3 pt-1">
                {/* Bank Account Info for Offline Deposits */}
                {bankAccounts.length > 0 && (
                  <div className="p-3 bg-muted/30 border rounded-xl text-xs space-y-1.5">
                    <span className="font-semibold text-foreground flex items-center gap-1.5 text-[11px]">
                      <Building2 className="w-3.5 h-3.5 text-primary" />
                      Institute Bank Account Details:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                      <div>
                        <span>Bank: </span>
                        <strong className="text-foreground">{bankAccounts[0].bank_name}</strong>
                      </div>
                      <div>
                        <span>A/C No: </span>
                        <strong className="text-foreground font-mono">{bankAccounts[0].account_number}</strong>
                      </div>
                      <div>
                        <span>IFSC: </span>
                        <strong className="text-foreground font-mono">{bankAccounts[0].ifsc_code}</strong>
                      </div>
                      <div>
                        <span>Branch: </span>
                        <span className="text-foreground">{bankAccounts[0].branch_name || "Main Branch"}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Transaction Ref */}
                <div className="space-y-1.5">
                  <Label htmlFor="tx-ref" className="text-xs font-medium">
                    {method === "cheque" ? "Cheque Number *" : "Cash Receipt Reference *"}
                  </Label>
                  <Input
                    id="tx-ref"
                    value={transactionRef}
                    maxLength={100}
                    onChange={(e) => {
                      setTransactionRef(e.target.value);
                      clearError("transactionRef");
                    }}
                    placeholder={method === "cheque" ? "e.g. CHQ-897512" : "e.g. REC-2026-0042"}
                    className={errorInputClass(Boolean(fieldErrors.transactionRef), "h-9 text-xs font-mono")}
                  />
                  <FieldError message={fieldErrors.transactionRef} />
                </div>

                {/* Payment Proof Upload */}
                <div className="space-y-1.5">
                  <Label htmlFor="proof-file" className="text-xs font-medium">
                    Upload {method === "cheque" ? "Cheque Photo / Scan *" : "Deposit Slip / Receipt (Optional)"}
                  </Label>
                  <div
                    className={errorInputClass(
                      Boolean(fieldErrors.proofFile),
                      "border border-dashed border-input rounded-xl p-3 flex flex-col items-center justify-center text-center hover:bg-muted/30 transition-colors"
                    )}
                  >
                    <Upload className="w-5 h-5 text-muted-foreground mb-1" />
                    <input
                      id="proof-file"
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        if (file && file.size > MAX_PROOF_SIZE_BYTES) {
                          setFieldErrors((prev) => ({
                            ...prev,
                            proofFile: "Payment proof file must be 5 MB or smaller.",
                          }));
                          setProofFile(null);
                          e.target.value = "";
                          return;
                        }
                        setProofFile(file);
                        clearError("proofFile");
                      }}
                      className="text-xs text-muted-foreground file:mr-2 file:py-1 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary/20 cursor-pointer"
                    />
                    {proofFile && (
                      <span className="text-[11px] text-emerald-600 font-medium mt-1 truncate max-w-full">
                        Selected: {proofFile.name} ({(proofFile.size / 1024).toFixed(0)} KB)
                      </span>
                    )}
                  </div>
                  <FieldError message={fieldErrors.proofFile} />
                </div>

                {/* Optional Note */}
                <div className="space-y-1.5">
                  <Label htmlFor="pay-note" className="text-xs font-medium">
                    Remarks / Branch Deposited At (Optional)
                  </Label>
                  <Input
                    id="pay-note"
                    value={paymentNote}
                    maxLength={300}
                    onChange={(e) => {
                      setPaymentNote(e.target.value);
                      clearError("paymentNote");
                    }}
                    placeholder="e.g. Deposited at Central Branch reception desk"
                    className={errorInputClass(Boolean(fieldErrors.paymentNote), "h-9 text-xs")}
                  />
                  <FieldError message={fieldErrors.paymentNote} />
                </div>
              </div>
            )}

            <DialogFooter className="mt-4 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDialogClose}
                disabled={loading}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={loading}
                className="text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {loading ? (
                  "Processing..."
                ) : method === "online" ? (
                  <>
                    <span>Generate Razorpay Link</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <span>Submit Payment Proof</span>
                    <Upload className="w-3.5 h-3.5" />
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default StudentPayRemainingFeeDialog;
