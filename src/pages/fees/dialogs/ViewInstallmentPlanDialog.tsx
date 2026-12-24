import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Wallet,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/useToast";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

interface ViewInstallmentPlanDialogProps {
  open: boolean;
  onClose: () => void;
  installment: any;
  message?: string | null;
  canCollectPayment?: boolean;
  onGenerateRazorpayLink?: (
    studentFeeId: string,
    installmentItemId: string,
  ) => Promise<{ short_url?: string } | null>;
  onRecordOfflinePayment?: (installment: any, item: any) => void;
}

export function ViewInstallmentPlanDialog({
  open,
  onClose,
  installment,
  message,
  canCollectPayment = false,
  onGenerateRazorpayLink,
  onRecordOfflinePayment,
}: ViewInstallmentPlanDialogProps) {
  const toast = useToast();
  const [generatingItemId, setGeneratingItemId] = useState<string | null>(null);
  const [generatedLinks, setGeneratedLinks] = useState<Record<string, string>>({});
  const [copiedItemId, setCopiedItemId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setGeneratingItemId(null);
      setGeneratedLinks({});
      setCopiedItemId(null);
    }
  }, [open, installment?.id]);

  if (!installment) return null;

  const items = installment.items || [];
  const totalAmount =
    installment.total_amount_after_installment !== undefined &&
    installment.total_amount_after_installment !== null
      ? Number(installment.total_amount_after_installment)
      : items.reduce((acc: number, curr: any) => acc + Number(curr.amount || 0), 0);
  const netRemainingAmount = items.reduce(
    (acc: number, curr: any) => acc + (curr.is_paid ? 0 : Number(curr.amount || 0)),
    0,
  );
  const studentFeeId = String(installment.student_fee?.id || installment.student_fee || "");
  const planStatus = String(installment.status || "").toLowerCase();
  const isApproved = planStatus === "approved";
  const isPendingApproval = planStatus === "pending_approval" || planStatus === "pending";

  const statusColors: Record<string, string> = {
    approved: "bg-green-500/10 text-green-500 border-green-500/20",
    completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    pending: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    pending_approval: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    rejected: "bg-red-500/10 text-red-500 border-red-500/20",
  };

  const handleGenerateLink = async (itemId: string) => {
    if (!onGenerateRazorpayLink || !studentFeeId) return;
    setGeneratingItemId(itemId);
    try {
      const res = await onGenerateRazorpayLink(studentFeeId, itemId);
      if (res?.short_url) {
        setGeneratedLinks((prev) => ({ ...prev, [itemId]: res.short_url! }));
      }
    } finally {
      setGeneratingItemId(null);
    }
  };

  const handleCopy = (itemId: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedItemId(itemId);
    toast.success("Payment link copied to clipboard.");
    setTimeout(() => setCopiedItemId(null), 2000);
  };

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-heading flex items-center gap-2">
            <span>Installment Plan Details</span>
          </SheetTitle>
          <SheetDescription>
            View the installment schedule, approval status, and collect installment payments.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 py-3 text-sm">
          {message && (
            <div className="bg-green-500/10 border border-green-500/20 text-green-600 rounded-xl p-3 flex items-start gap-2">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-green-500" />
              <div>
                <p className="font-semibold text-xs">Success</p>
                <p className="text-xs opacity-90">{message}</p>
              </div>
            </div>
          )}

          {isPendingApproval && (
            <div className="bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300 rounded-xl p-3 flex items-start gap-2 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                This plan is currently <strong>Pending Super Admin Approval</strong>. Payments linked to this plan cannot be verified or collected until Super Admin approves it.
              </span>
            </div>
          )}

          {installment.rejection_reason && (
            <div className="bg-red-500/10 border border-red-500/25 text-red-700 dark:text-red-300 rounded-xl p-3 text-xs">
              <strong>Rejection Reason:</strong> {installment.rejection_reason}
            </div>
          )}

          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-3 bg-muted/30 p-3 rounded-xl border border-border">
            <div>
              <span className="text-xs text-muted-foreground block">Student Name</span>
              <span className="font-semibold text-foreground">
                {installment.student_name || installment.student?.full_name || "—"}
              </span>
            </div>
            <div>
              <span className="text-xs text-muted-foreground block">Status</span>
              <span
                className={cn(
                  "inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize mt-0.5",
                  statusColors[planStatus] ||
                    "bg-muted text-muted-foreground border-muted-foreground/20",
                )}
              >
                {installment.status_display || installment.status?.replace(/_/g, " ") || "Pending Approval"}
              </span>
            </div>
            <div className="mt-2">
              <span className="text-xs text-muted-foreground block">
                Total After Installment
              </span>
              <span className="text-base font-bold text-primary">
                {formatCurrency(totalAmount)}
              </span>
            </div>
            <div className="mt-2">
              <span className="text-xs text-muted-foreground block">Created At</span>
              <span className="font-medium text-foreground">
                {installment.created_at ? formatDate(installment.created_at) : "—"}
              </span>
            </div>
            {installment.installment_months && (
              <div className="mt-1">
                <span className="text-xs text-muted-foreground block">Plan Option</span>
                <span className="font-semibold text-foreground">
                  {installment.installment_months} Months (+{Number(installment.charge_percentage ?? 1).toFixed(2)}% / inst.)
                </span>
              </div>
            )}
            {installment.per_installment_amount !== undefined &&
              installment.per_installment_amount !== null && (
                <div className="mt-1">
                  <span className="text-xs text-muted-foreground block">Per Installment (Gross)</span>
                  <span className="font-semibold font-mono text-foreground">
                    {formatCurrency(Number(installment.per_installment_amount))}
                  </span>
                </div>
              )}
            {installment.base_amount !== undefined && installment.base_amount !== null && (
              <div className="mt-1">
                <span className="text-xs text-muted-foreground block">Base Fee Amount</span>
                <span className="font-semibold font-mono text-foreground">
                  {formatCurrency(Number(installment.base_amount))}
                </span>
              </div>
            )}
            {Number(installment.token_deducted || 0) > 0 && (
              <div className="mt-1">
                <span className="text-xs text-muted-foreground block">Token Deducted</span>
                <span className="font-semibold font-mono text-emerald-600">
                  -{formatCurrency(Number(installment.token_deducted))}
                </span>
              </div>
            )}
            <div className="mt-1 col-span-2 pt-2 border-t border-border/60 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Remaining Unpaid Balance</span>
              <span className="font-bold font-mono text-foreground">
                {formatCurrency(netRemainingAmount)}
              </span>
            </div>
          </div>

          {/* Installment Items Table */}
          <div className="space-y-2">
            <h4 className="font-heading font-semibold text-sm">Installment Schedule</h4>
            <div className="border border-border rounded-xl overflow-hidden bg-card text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-muted/40 border-b border-border font-medium text-muted-foreground">
                    <th className="p-3">#</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Due Date</th>
                    <th className="p-3">Status</th>
                    {canCollectPayment && isApproved && <th className="p-3 text-right">Collect</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((item: any, idx: number) => {
                    const linkUrl = generatedLinks[item.id];
                    const isGenerating = generatingItemId === item.id;
                    return (
                      <tr key={item.id || idx} className="hover:bg-muted/10 transition-colors">
                        <td className="p-3 font-medium text-muted-foreground align-top">
                          Installment {idx + 1}
                        </td>
                        <td className="p-3 font-semibold text-foreground align-top">
                          <div>{formatCurrency(Number(item.amount))}</div>
                          {Number(item.token_deducted || 0) > 0 && (
                            <div className="text-[10px] font-normal text-emerald-600">
                              Gross {formatCurrency(Number(item.original_amount ?? item.amount))} − Token{" "}
                              {formatCurrency(Number(item.token_deducted))}
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-muted-foreground align-top">
                          {formatDate(item.due_date)}
                        </td>
                        <td className="p-3 align-top">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap inline-block",
                              item.is_paid
                                ? "bg-green-500/10 text-green-500 border-green-500/20"
                                : "bg-red-500/10 text-red-500 border-red-500/20",
                            )}
                          >
                            {item.is_paid ? `Paid ${item.paid_at ? formatDate(item.paid_at) : ""}` : "Unpaid"}
                          </span>
                        </td>
                        {canCollectPayment && isApproved && (
                          <td className="p-3 text-right align-top">
                            {item.is_paid ? (
                              <span className="text-[11px] text-muted-foreground">—</span>
                            ) : (
                              <div className="flex flex-col items-end gap-1.5">
                                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                  {onGenerateRazorpayLink && studentFeeId && (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      className="h-7 px-2 text-[11px] gap-1"
                                      disabled={isGenerating}
                                      onClick={() => handleGenerateLink(item.id)}
                                    >
                                      {isGenerating ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Link2 className="w-3 h-3" />
                                      )}
                                      {linkUrl ? "Regenerate Link" : "Razorpay Link"}
                                    </Button>
                                  )}
                                  {onRecordOfflinePayment && (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="secondary"
                                      className="h-7 px-2 text-[11px] gap-1"
                                      onClick={() => onRecordOfflinePayment(installment, item)}
                                    >
                                      <Wallet className="w-3 h-3" />
                                      Record Offline
                                    </Button>
                                  )}
                                </div>
                                {linkUrl && (
                                  <div className="flex items-center gap-1 bg-muted/60 border border-border rounded-md px-2 py-1 text-[10px]">
                                    <a
                                      href={linkUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-primary font-medium hover:underline inline-flex items-center gap-1 max-w-[150px] truncate"
                                    >
                                      {linkUrl}
                                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => handleCopy(item.id, linkUrl)}
                                      className="p-0.5 text-muted-foreground hover:text-foreground"
                                      title="Copy link"
                                    >
                                      {copiedItemId === item.id ? (
                                        <Check className="w-3 h-3 text-emerald-600" />
                                      ) : (
                                        <Copy className="w-3 h-3" />
                                      )}
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <SheetFooter>
          <Button onClick={onClose} className="w-full bg-primary hover:bg-primary-dark text-primary-foreground">
            Close
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
