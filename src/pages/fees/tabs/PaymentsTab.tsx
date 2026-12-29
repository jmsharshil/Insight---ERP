import { useState, useEffect, useCallback } from "react";
import { useDispatch } from "react-redux";
import {
  Eye,
  FileText,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
  CreditCard,
  Calendar,
  Phone,
  Mail,
  GraduationCap,
  AlertCircle,
  Loader2,
  Receipt,
  Hash,
} from "lucide-react";
import DataTable, { type DataTableColumn } from "@/components/common/DataTable";
import { FeeTableSkeleton } from "@/components/common/Skeletons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { type StudentFee } from "@/redux/slices/feesSlice";
import { feesActions } from "@/redux/actions";
import { API } from "@/service/api";
import type { AppDispatch } from "@/store";
import { getAllowedPaymentActions } from "../dialogs/VerifyPaymentDialog";
import { useAuth } from "@/hooks/useAuth";
import { clearPersistedFilters, getFilterStorageKey } from "@/utils/persistedFilters";

export interface AdmissionPaymentSummary {
  admission_id: number | string;
  admission_code?: string;
  student_id?: string;
  admission_number?: string;
  student_name?: string;
  student_email?: string;
  student_phone?: string;
  course_name?: string;
  batch_name?: string;
  fee_structure_name?: string;
  total_fees?: string | number;
  total_paid?: string | number;
  remaining_fees?: string | number;
  payment_count?: number;
  latest_payment_date?: string | null;
}

export interface PaymentTransactionItem {
  id: string;
  student?: string;
  student_name?: string;
  student_email?: string;
  student_phone?: string;
  admission?: number | string;
  admission_id?: number | string;
  student_fee?: string;
  installment_item?: string | null;
  amount: string | number;
  payment_mode?: string;
  payment_mode_display?: string;
  transaction_ref?: string | null;
  payment_proof?: string | null;
  payment_proof_url?: string | null;
  payment_document?: string | null;
  payment_type?: string;
  payment_type_display?: string;
  payment_label?: string;
  status: string;
  status_display?: string;
  receipt_number?: string | null;
  payment_date?: string | null;
  created_at?: string | null;
  verified_at?: string | null;
  course_name?: string;
  batch_name?: string;
  fee_structure_name?: string;
  note?: string | null;
  remarks?: string | null;
  rejection_reason?: string | null;
  bank_account_name?: string | null;
  payer_bank_name?: string | null;
  cheque_number?: string | null;
  name_on_cheque?: string | null;
  cheque_date?: string | null;
  deposited_amount?: string | number | null;
  deposit_bank_account?: string | null;
  deposit_bank_account_name?: string | null;
  deposit_date?: string | null;
  deposit_slip_url?: string | null;
  collected_at?: string | null;
  deposited_at?: string | null;
  credited_at?: string | null;
  bounced_at?: string | null;
  bounce_reason?: string | null;
}

export interface AdmissionPaymentDetail extends AdmissionPaymentSummary {
  payments: PaymentTransactionItem[];
}

interface PaymentsMeta {
  count: number;
  next: string | null;
  previous: string | null;
  page_size: number;
}

interface PaymentsTabProps {
  payments: AdmissionPaymentSummary[];
  paymentsLoading: boolean;
  setVerifyingPayment: (p: any, initialAction?: string) => void;
  userRole?: string;
  students: any[];
  studentFees: StudentFee[];
  payStudentName: string;
  setPayStudentName: (s: string) => void;
  payStatus: string;
  setPayStatus: (s: string) => void;
  payMode?: string;
  setPayMode?: (s: string) => void;
  payDateFrom?: string;
  setPayDateFrom?: (s: string) => void;
  payDateTo?: string;
  setPayDateTo?: (s: string) => void;
  payOrdering?: string;
  setPayOrdering?: (s: string) => void;
  payPage?: number;
  setPayPage?: (p: number) => void;
  paymentsMeta?: PaymentsMeta;
  paymentsRefreshKey?: number;
}

const STATUS_BADGE_STYLES: Record<string, string> = {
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

const QUICK_ACTION_LABELS: Record<string, string> = {
  received: "Received",
  approved: "Approve",
  collected: "Collected",
  deposited: "Deposited",
  credited: "Credited",
  bounced: "Bounced",
  verified: "Verify",
  rejected: "Reject",
};

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "approval_pending", label: "Approval Pending" },
  { value: "received", label: "Received (Cash)" },
  { value: "approved", label: "Approved (Cash)" },
  { value: "collected", label: "Collected (Cheque)" },
  { value: "deposited", label: "Deposited (Cheque)" },
  { value: "credited", label: "Credited (Cheque)" },
  { value: "bounced", label: "Bounced (Cheque)" },
  { value: "verified", label: "Verified (Online)" },
  { value: "rejected", label: "Rejected" },
];

function formatDateTimeValue(val?: string | null): string {
  if (!val) return "—";
  const normalized = val.includes(" ") && !val.includes("T") ? val.replace(" ", "T") : val;
  const parsed = new Date(normalized);
  if (isNaN(parsed.getTime())) return val;
  return parsed.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

export default function PaymentsTab({
  payments,
  paymentsLoading,
  setVerifyingPayment,
  userRole,
  payStudentName,
  setPayStudentName,
  payStatus,
  setPayStatus,
  payMode = "all",
  setPayMode,
  payDateFrom = "",
  setPayDateFrom,
  payDateTo = "",
  setPayDateTo,
  payOrdering = "-latest_payment_date",
  setPayOrdering,
  payPage = 1,
  setPayPage,
  paymentsMeta,
  paymentsRefreshKey = 0,
}: PaymentsTabProps) {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useAuth();
  const payFiltersKey = getFilterStorageKey("fees_payments", user?.id);
  const payPageKey = `${payFiltersKey}:page`;

  // Detailed payment drawer state (GET /api/v1/payments/<admission_id>/)
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<number | string | null>(null);
  const [detailData, setDetailData] = useState<AdmissionPaymentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Drawer-level optional query param filters
  const [detailStatus, setDetailStatus] = useState("all");
  const [detailMode, setDetailMode] = useState("all");
  const [detailDateFrom, setDetailDateFrom] = useState("");
  const [detailDateTo, setDetailDateTo] = useState("");

  const fetchAdmissionPaymentDetail = useCallback(
    (
      admissionId: number | string,
      opts?: { status?: string; payment_mode?: string; date_from?: string; date_to?: string },
    ) => {
      const params = new URLSearchParams();
      if (opts?.status && opts.status !== "all") params.set("status", opts.status);
      if (opts?.payment_mode && opts.payment_mode !== "all") params.set("payment_mode", opts.payment_mode);
      if (opts?.date_from) params.set("date_from", opts.date_from);
      if (opts?.date_to) params.set("date_to", opts.date_to);
      const qs = params.toString();
      const endPoint = `${API.PAYMENTS.DETAIL(admissionId)}${qs ? `?${qs}` : ""}`;

      setDetailError(null);
      dispatch({
        type: feesActions.GET_PAYMENT_DETAIL,
        method: "GET",
        endPoint,
        auth: true,
        setLoading: setDetailLoading,
        getResponse: (res: any) => {
          const payload = res?.data && !Array.isArray(res.data) ? res.data : res;
          if (res?.success === false) {
            setDetailError(res?.message || "Admission payment record not found.");
            setDetailData(null);
          } else {
            setDetailData(payload);
          }
        },
        getError: (err: any) => {
          const msg =
            err?.response?.data?.message ||
            err?.response?.data?.detail ||
            err?.message ||
            "Failed to load admission payment details.";
          setDetailError(msg);
          setDetailData(null);
        },
      });
    },
    [dispatch],
  );

  // Open detail drawer for an admission
  const handleOpenAdmissionDetail = (row: AdmissionPaymentSummary) => {
    if (!row?.admission_id) return;
    setSelectedAdmissionId(row.admission_id);
    setDetailData({ ...row, payments: [] });
    setDetailStatus("all");
    setDetailMode("all");
    setDetailDateFrom("");
    setDetailDateTo("");
  };

  // Fetch / re-fetch detail whenever selectedAdmissionId, drawer filters, or paymentsRefreshKey changes
  useEffect(() => {
    if (!selectedAdmissionId) return;
    fetchAdmissionPaymentDetail(selectedAdmissionId, {
      status: detailStatus,
      payment_mode: detailMode,
      date_from: detailDateFrom,
      date_to: detailDateTo,
    });
  }, [
    selectedAdmissionId,
    detailStatus,
    detailMode,
    detailDateFrom,
    detailDateTo,
    paymentsRefreshKey,
    fetchAdmissionPaymentDetail,
  ]);

  const hasActiveFilters =
    Boolean(payStudentName.trim()) ||
    payStatus !== "all" ||
    payMode !== "all" ||
    Boolean(payDateFrom) ||
    Boolean(payDateTo);

  const handleResetFilters = () => {
    clearPersistedFilters(payFiltersKey);
    clearPersistedFilters(payPageKey);
    setPayStudentName("");
    setPayStatus("all");
    setPayMode?.("all");
    setPayDateFrom?.("");
    setPayDateTo?.("");
    setPayOrdering?.("-latest_payment_date");
    setPayPage?.(1);
  };

  const cols: DataTableColumn<AdmissionPaymentSummary>[] = [
    {
      key: "admission_code",
      header: "Admission",
      render: (r) => (
        <div className="space-y-0.5">
          <div className="font-mono text-xs font-semibold text-foreground">
            {r.admission_code || (r.admission_id ? `#${r.admission_id}` : "—")}
          </div>
          {r.admission_number && (
            <div className="font-mono text-[11px] text-muted-foreground">
              {r.admission_number}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "student_name",
      header: "Student",
      render: (r) => (
        <div className="space-y-0.5 min-w-[160px]">
          <div className="font-medium text-sm text-foreground">{r.student_name || "—"}</div>
          {(r.student_phone || r.student_email) && (
            <div className="text-[11px] text-muted-foreground truncate max-w-[210px]">
              {r.student_phone || r.student_email}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "course_name",
      header: "Course / Batch",
      render: (r) => (
        <div className="space-y-0.5 min-w-[160px]">
          <div className="text-xs font-medium text-foreground">{r.course_name || "—"}</div>
          <div className="text-[11px] text-muted-foreground">
            {[r.batch_name, r.fee_structure_name].filter(Boolean).join(" • ") || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "total_fees",
      header: "Total Fees",
      className: "font-mono text-xs font-medium whitespace-nowrap",
      render: (r) => formatCurrency(Number(r.total_fees || 0)),
    },
    {
      key: "total_paid",
      header: "Total Paid",
      className: "font-mono text-xs font-semibold text-emerald-700 whitespace-nowrap",
      render: (r) => formatCurrency(Number(r.total_paid || 0)),
    },
    {
      key: "remaining_fees",
      header: "Remaining",
      className: "whitespace-nowrap",
      render: (r) => {
        const rem = Number(r.remaining_fees || 0);
        if (rem <= 0) {
          return (
            <Badge
              variant="outline"
              className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-medium"
            >
              Fully Paid
            </Badge>
          );
        }
        return (
          <span className="font-mono text-xs font-semibold text-amber-700">
            {formatCurrency(rem)}
          </span>
        );
      },
    },
    {
      key: "payment_count",
      header: "Payments",
      className: "text-center",
      render: (r) => (
        <Badge variant="secondary" className="font-mono text-xs font-semibold">
          {r.payment_count ?? 0}
        </Badge>
      ),
    },
    {
      key: "latest_payment_date",
      header: "Latest Payment",
      className: "text-xs text-muted-foreground whitespace-nowrap",
      render: (r) => (r.latest_payment_date ? formatDate(r.latest_payment_date) : "—"),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs gap-1 px-2.5 text-primary border-primary/30 hover:bg-primary/5"
          onClick={(e) => {
            e.stopPropagation();
            handleOpenAdmissionDetail(r);
          }}
        >
          <Eye className="w-3.5 h-3.5" /> View
        </Button>
      ),
    },
  ];

  const totalCount = paymentsMeta?.count ?? payments.length;
  const pageSize = paymentsMeta?.page_size ?? 50;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <>
      {/* Filter Card */}
      <div className="bg-card border border-border rounded-xl p-4 mb-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Filter Payment Summaries</h3>
            <p className="text-xs text-muted-foreground">
              Search admission-wise payment summaries by student, status, payment mode, or date range.
            </p>
          </div>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2 space-y-1">
            <Label className="text-[11px] text-muted-foreground">Search</Label>
            <Input
              placeholder="Student name, admission code, email, phone..."
              value={payStudentName}
              onChange={(e) => setPayStudentName(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Status</Label>
            <Select value={payStatus} onValueChange={setPayStatus}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {setPayMode && (
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">Payment Mode</Label>
              <Select value={payMode} onValueChange={setPayMode}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="All Modes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Modes</SelectItem>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="cheque">Cheque</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="upi">UPI</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {setPayDateFrom && (
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">From Date</Label>
              <Input
                type="date"
                value={payDateFrom}
                onChange={(e) => setPayDateFrom(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          )}

          {setPayDateTo && (
            <div className="space-y-1">
              <Label className="text-[11px] text-muted-foreground">To Date</Label>
              <Input
                type="date"
                value={payDateTo}
                onChange={(e) => setPayDateTo(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          )}
        </div>

        {setPayOrdering && (
          <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs">
            <span className="text-muted-foreground">
              Showing <strong className="text-foreground">{payments.length}</strong> of{" "}
              <strong className="text-foreground">{totalCount}</strong> admission record(s)
            </span>
          </div>
        )}
      </div>

      {/* Summary List Table */}
      {paymentsLoading ? (
        <FeeTableSkeleton columns={9} rows={6} hasFilter={false} />
      ) : payments.length === 0 ? (
        <div className="col-span-full py-12 text-center text-muted-foreground bg-muted/20 border border-dashed rounded-xl">
          No payment summaries found.
        </div>
      ) : (
        <div className="space-y-3">
          <DataTable
            columns={cols}
            data={payments}
            loading={paymentsLoading}
            onRowClick={handleOpenAdmissionDetail}
            searchable={false}
          />

          {/* Server Pagination */}
          {setPayPage && (paymentsMeta?.next || paymentsMeta?.previous || totalCount > pageSize) && (
            <div className="flex items-center justify-between bg-card border border-border rounded-xl px-4 py-2.5 text-xs">
              <span className="text-muted-foreground">
                Page <strong className="text-foreground">{payPage}</strong> of{" "}
                <strong className="text-foreground">{totalPages}</strong> ({totalCount} total)
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs gap-1"
                  disabled={!paymentsMeta?.previous && payPage <= 1}
                  onClick={() => setPayPage(Math.max(1, payPage - 1))}
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs gap-1"
                  disabled={!paymentsMeta?.next && payPage >= totalPages}
                  onClick={() => setPayPage(payPage + 1)}
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Detailed Payment Sheet (GET /api/v1/payments/<admission_id>/) */}
      <Sheet
        open={selectedAdmissionId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedAdmissionId(null);
            setDetailData(null);
            setDetailError(null);
          }
        }}
      >
        <SheetContent className="w-full sm:max-w-3xl overflow-y-auto flex flex-col gap-0 p-0">
          <SheetHeader className="p-6 pb-4 border-b border-border bg-muted/20">
            <div className="flex flex-wrap items-start justify-between gap-3 pr-6">
              <div>
                <SheetTitle className="font-heading text-lg flex items-center gap-2 flex-wrap">
                  <span>{detailData?.student_name || "Admission Payment Details"}</span>
                  {detailData?.admission_code && (
                    <Badge variant="outline" className="font-mono text-xs bg-background">
                      {detailData.admission_code}
                    </Badge>
                  )}
                </SheetTitle>
                <SheetDescription className="mt-1 space-y-1">
                  {detailData?.admission_number && (
                    <span className="block font-mono text-xs text-muted-foreground">
                      Admission #: {detailData.admission_number}
                    </span>
                  )}
                  <span className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-0.5">
                    {detailData?.student_phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {detailData.student_phone}
                      </span>
                    )}
                    {detailData?.student_email && (
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3 h-3" /> {detailData.student_email}
                      </span>
                    )}
                    {detailData?.course_name && (
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="w-3 h-3" />
                        {[detailData.course_name, detailData.batch_name, detailData.fee_structure_name]
                          .filter(Boolean)
                          .join(" • ")}
                      </span>
                    )}
                  </span>
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Summary KPI Strip */}
            {detailData && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-border bg-card p-3">
                  <span className="text-[11px] text-muted-foreground block">Total Fees</span>
                  <span className="font-mono font-bold text-sm text-foreground">
                    {formatCurrency(Number(detailData.total_fees || 0))}
                  </span>
                </div>
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3">
                  <span className="text-[11px] text-emerald-700 block">Total Paid</span>
                  <span className="font-mono font-bold text-sm text-emerald-700">
                    {formatCurrency(Number(detailData.total_paid || 0))}
                  </span>
                </div>
                <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3">
                  <span className="text-[11px] text-amber-800 block">Remaining Fees</span>
                  <span className="font-mono font-bold text-sm text-amber-700">
                    {formatCurrency(Number(detailData.remaining_fees || 0))}
                  </span>
                </div>
                <div className="rounded-xl border border-border bg-card p-3">
                  <span className="text-[11px] text-muted-foreground block">Payments</span>
                  <span className="font-mono font-bold text-sm text-foreground">
                    {detailData.payment_count ?? detailData.payments?.length ?? 0}
                  </span>
                  {detailData.latest_payment_date && (
                    <span className="text-[10px] text-muted-foreground block mt-0.5">
                      Latest: {formatDate(detailData.latest_payment_date)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Payments List */}
            {detailLoading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-xs">Loading payment transactions...</span>
              </div>
            ) : detailError ? (
              <div className="py-10 px-4 text-center rounded-xl border border-red-200 bg-red-50/60 space-y-2">
                <AlertCircle className="w-7 h-7 text-red-500 mx-auto" />
                <p className="text-sm font-medium text-red-700">{detailError}</p>
              </div>
            ) : !detailData?.payments || detailData.payments.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground border border-dashed rounded-xl bg-muted/10">
                No payment transactions match the selected filters.
              </div>
            ) : (
              <div className="space-y-3">
                {detailData.payments.map((p) => {
                  const allowedActions = getAllowedPaymentActions(p, userRole);
                  const proofUrl = p.payment_proof_url || p.payment_proof;
                  const hasChequeDetails =
                    p.payment_mode === "cheque" &&
                    Boolean(
                      p.cheque_number ||
                        p.payer_bank_name ||
                        p.name_on_cheque ||
                        p.deposit_bank_account_name ||
                        p.deposit_date ||
                        p.collected_at ||
                        p.deposited_at ||
                        p.credited_at ||
                        p.bounced_at ||
                        p.bounce_reason,
                    );
                  const isWaitingSuperAdmin =
                    p.payment_mode === "cash" &&
                    p.status === "received" &&
                    userRole !== "super_admin";

                  return (
                    <div
                      key={p.id}
                      className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/50 pb-2.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-foreground inline-flex items-center gap-1">
                              <Receipt className="w-3.5 h-3.5 text-primary" />
                              {p.receipt_number || "No Receipt #"}
                            </span>
                            {(p.payment_label || p.payment_type_display || p.payment_type) && (
                              <Badge variant="secondary" className="text-[10px] font-medium">
                                {p.payment_label || p.payment_type_display || p.payment_type?.replace(/_/g, " ")}
                              </Badge>
                            )}
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize",
                                STATUS_BADGE_STYLES[p.status] ||
                                  "bg-muted text-muted-foreground border-border",
                              )}
                            >
                              {p.status_display || p.status?.replace(/_/g, " ")}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              Paid: {p.payment_date ? formatDate(p.payment_date) : "—"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <CreditCard className="w-3 h-3" />
                              {p.payment_mode_display || p.payment_mode?.replace(/_/g, " ") || "—"}
                            </span>
                            {p.transaction_ref && (
                              <span className="font-mono inline-flex items-center gap-1">
                                <Hash className="w-3 h-3" />
                                {p.transaction_ref}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-mono text-base font-bold text-primary">
                            {formatCurrency(Number(p.amount || 0))}
                          </div>
                          {p.credited_at ? (
                            <div className="text-[10px] text-emerald-700">
                              Credited: {formatDateTimeValue(p.credited_at)}
                            </div>
                          ) : p.verified_at ? (
                            <div className="text-[10px] text-emerald-700">
                              Verified: {formatDateTimeValue(p.verified_at)}
                            </div>
                          ) : p.created_at ? (
                            <div className="text-[10px] text-muted-foreground">
                              Recorded: {formatDateTimeValue(p.created_at)}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      {/* Cheque Lifecycle Details */}
                      {hasChequeDetails && (
                        <div className="rounded-lg border border-border/70 bg-muted/20 p-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                          {p.payer_bank_name && (
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Payer Bank</span>
                              <span className="font-medium text-foreground">{p.payer_bank_name}</span>
                            </div>
                          )}
                          {p.cheque_number && (
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Cheque No.</span>
                              <span className="font-mono font-semibold text-foreground">{p.cheque_number}</span>
                            </div>
                          )}
                          {p.name_on_cheque && (
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Name on Cheque</span>
                              <span className="font-medium text-foreground">{p.name_on_cheque}</span>
                            </div>
                          )}
                          {p.cheque_date && (
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Cheque Date</span>
                              <span className="font-medium text-foreground">{formatDate(p.cheque_date)}</span>
                            </div>
                          )}
                          {p.deposited_amount && (
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Deposited Amount</span>
                              <span className="font-mono font-semibold text-foreground">
                                {formatCurrency(Number(p.deposited_amount))}
                              </span>
                            </div>
                          )}
                          {p.deposit_date && (
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Deposit Date</span>
                              <span className="font-medium text-foreground">{formatDate(p.deposit_date)}</span>
                            </div>
                          )}
                          {p.deposit_bank_account_name && (
                            <div className="col-span-2 sm:col-span-3">
                              <span className="text-[10px] text-muted-foreground block">Deposit Bank Account</span>
                              <span className="font-medium text-foreground">{p.deposit_bank_account_name}</span>
                            </div>
                          )}
                          {p.collected_at && (
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Collected At</span>
                              <span className="text-[11px] text-foreground">{formatDateTimeValue(p.collected_at)}</span>
                            </div>
                          )}
                          {p.deposited_at && (
                            <div>
                              <span className="text-[10px] text-muted-foreground block">Deposited At</span>
                              <span className="text-[11px] text-foreground">{formatDateTimeValue(p.deposited_at)}</span>
                            </div>
                          )}
                          {p.bounced_at && (
                            <div>
                              <span className="text-[10px] text-red-600 block">Bounced At</span>
                              <span className="text-[11px] text-red-700">{formatDateTimeValue(p.bounced_at)}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {p.bounce_reason && (
                        <div className="text-xs bg-red-50 text-red-700 p-2.5 rounded-lg border border-red-200">
                          <strong>Bounce Reason:</strong> {p.bounce_reason}
                        </div>
                      )}

                      {p.note && (
                        <p className="text-xs italic bg-muted/40 p-2.5 rounded-lg border border-border/60 text-muted-foreground">
                          {p.note}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {proofUrl && (
                            <a
                              href={proofUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline bg-muted/40 px-2.5 py-1 rounded-md border border-border"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Proof
                            </a>
                          )}
                          {p.deposit_slip_url && (
                            <a
                              href={p.deposit_slip_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline bg-muted/40 px-2.5 py-1 rounded-md border border-border"
                            >
                              <FileText className="w-3.5 h-3.5" /> View Deposit Slip
                            </a>
                          )}
                          {p.payment_document && (
                            <a
                              href={p.payment_document}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline bg-muted/40 px-2.5 py-1 rounded-md border border-border"
                            >
                              <FileText className="w-3.5 h-3.5" /> View Receipt PDF
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {isWaitingSuperAdmin && (
                            <span className="text-[11px] font-medium text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-1 rounded-md">
                              Waiting for Super Admin approval
                            </span>
                          )}
                          {allowedActions.map((act) => {
                            const isDanger = act === "rejected" || act === "bounced";
                            const isSuccess = act === "approved" || act === "credited" || act === "verified";
                            return (
                              <Button
                                key={act}
                                size="sm"
                                variant={isDanger ? "outline" : "default"}
                                className={cn(
                                  "h-7 text-xs gap-1 px-2.5",
                                  isDanger &&
                                    "border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700",
                                  isSuccess &&
                                    "bg-emerald-600 hover:bg-emerald-700 text-white",
                                  !isDanger &&
                                    !isSuccess &&
                                    "bg-primary hover:bg-primary/90 text-primary-foreground",
                                )}
                                onClick={() => setVerifyingPayment(p, act)}
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                {QUICK_ACTION_LABELS[act] || act}
                              </Button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <SheetFooter className="p-4 border-t border-border bg-muted/10">
            <Button
              variant="outline"
              onClick={() => {
                setSelectedAdmissionId(null);
                setDetailData(null);
                setDetailError(null);
              }}
            >
              Close
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
