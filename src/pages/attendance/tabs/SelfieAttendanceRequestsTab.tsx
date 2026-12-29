import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Check, X, MapPin, ImageOff, Loader2, RotateCcw } from "lucide-react";
import { dropdownActions } from "@/redux/actions";
import { API } from "@/service/api";
import type { AppDispatch } from "@/store";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import DataTable, { DataTableColumn } from "@/components/common/DataTable";
import {
  clearPersistedFilters,
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { validateRequired } from "@/utils/formValidation";
import { errorInputClass, FieldError } from "@/components/common/FieldError";

export interface SalesAttendanceApproval {
  id: string;
  user: string;
  user_name: string;
  user_email?: string;
  user_phone?: string;
  activity?: string | null;
  photo?: string | null;
  photo_url?: string | null;
  approval_type: "check_in" | "check_out";
  approval_type_display?: string;
  date: string;
  captured_at?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  status: "pending" | "cmo_approved" | "approved" | "rejected";
  status_display?: string;
  cmo_approved_by?: string | null;
  cmo_approved_by_name?: string | null;
  cmo_approved_at?: string | null;
  approved_by?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
  rejected_by?: string | null;
  rejected_by_name?: string | null;
  rejected_at?: string | null;
  rejection_reason?: string;
  attendance_record?: string | null;
  created_at?: string;
  updated_at?: string;
}

const ALL = "all";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  cmo_approved: "bg-blue-100 text-blue-700 border-blue-200",
  approved: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString([], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function SelfieAttendanceRequestsTab() {
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();
  const { user } = useAuth();

  const role = user?.role;
  const isCMO = role === "cmo";
  const isSuperAdmin = role === "super_admin";
  const canAct = isCMO || isSuperAdmin;

  const storageKey = getFilterStorageKey("attendance_selfie_requests", user?.id);
  const defaultFilters = {
    status: "pending",
    approval_type: ALL,
    date: "",
  };

  const [rows, setRows] = useState<SalesAttendanceApproval[]>([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState(() => loadPersistedFilters(storageKey, defaultFilters));

  useEffect(() => {
    savePersistedFilters(storageKey, filters);
  }, [storageKey, filters]);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<SalesAttendanceApproval | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | undefined>(undefined);
 
  const fetchApprovals = (f = filters) => {
    const p = new URLSearchParams();
    if (f.status && f.status !== ALL) p.set("status", f.status);
    if (f.approval_type && f.approval_type !== ALL) p.set("approval_type", f.approval_type);
    if (f.date) p.set("date", f.date);
    const qs = p.toString();

    setLoading(true);
    dispatch({
      type: dropdownActions.GET_DROPDOWN,
      method: "GET",
      endPoint: `${API.SALES.ATTENDANCE_APPROVALS}${qs ? `?${qs}` : ""}`,
      auth: true,
      getResponse: (res: any) => {
        const list = Array.isArray(res)
          ? res
          : res?.data?.results || res?.results || res?.data || [];
        setRows(Array.isArray(list) ? list : []);
        setLoading(false);
      },
      getError: (err: any) => {
        setLoading(false);
        setRows([]);
        toast.error(
          err?.response?.data?.detail ||
            err?.response?.data?.message ||
            "Failed to load selfie attendance requests."
        );
      },
    } as any);
  };

  useEffect(() => {
    fetchApprovals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Whether the current user can approve this specific row */
  const canApproveRow = (row: SalesAttendanceApproval) => {
    if (!canAct || row.user === user?.id) return false;
    if (isSuperAdmin) return row.status === "pending" || row.status === "cmo_approved";
    if (isCMO) return row.status === "pending";
    return false;
  };

  const canRejectRow = (row: SalesAttendanceApproval) =>
    canAct && row.user !== user?.id && (row.status === "pending" || row.status === "cmo_approved");

  const extractError = (err: any, fallback: string) =>
    err?.response?.data?.detail || err?.response?.data?.message || fallback;

  const handleApprove = (row: SalesAttendanceApproval) => {
    setActionId(row.id);
    dispatch({
      type: dropdownActions.GET_DROPDOWN,
      method: "POST",
      endPoint: API.SALES.ATTENDANCE_APPROVAL_APPROVE(row.id),
      body: {},
      auth: true,
      getResponse: (res: any) => {
        setActionId(null);
        toast.success(res?.message || "Request approved.");
        fetchApprovals();
      },
      getError: (err: any) => {
        setActionId(null);
        toast.error(extractError(err, "Failed to approve request."));
      },
    } as any);
  };

  const handleReject = () => {
    if (!rejectTarget) return;
    const reasonErr = validateRequired(rejectReason, "Rejection reason");
    if (reasonErr) {
      setRejectError(reasonErr);
      toast.error(reasonErr);
      return;
    }
    setRejectError(undefined);
    const target = rejectTarget;
    setActionId(target.id);
    dispatch({
      type: dropdownActions.GET_DROPDOWN,
      method: "POST",
      endPoint: API.SALES.ATTENDANCE_APPROVAL_REJECT(target.id),
      body: { reason: rejectReason.trim() },
      auth: true,
      getResponse: (res: any) => {
        setActionId(null);
        setRejectTarget(null);
        setRejectReason("");
        toast.success(res?.message || "Request rejected.");
        fetchApprovals();
      },
      getError: (err: any) => {
        setActionId(null);
        toast.error(extractError(err, "Failed to reject request."));
      },
    } as any);
  };

  const columns: DataTableColumn<any>[] = [
    {
      key: "photo",
      header: "Selfie",
      render: (row: SalesAttendanceApproval) =>
        row.photo_url ? (
          <button
            type="button"
            onClick={() => setPreviewUrl(row.photo_url!)}
            className="block w-11 h-11 rounded-lg overflow-hidden border border-border hover:ring-2 hover:ring-primary/40 transition"
          >
            <img src={row.photo_url} alt="Selfie" className="w-full h-full object-cover" />
          </button>
        ) : (
          <div className="w-11 h-11 rounded-lg bg-muted flex items-center justify-center">
            <ImageOff className="w-4 h-4 text-muted-foreground" />
          </div>
        ),
    },
    {
      key: "user_name",
      header: "Employee",
      render: (row: SalesAttendanceApproval) => (
        <div className="flex flex-col">
          <span className="font-medium text-foreground">{row.user_name || "—"}</span>
          <span className="text-[11px] text-muted-foreground">
            {row.user_phone || row.user_email || ""}
          </span>
        </div>
      ),
    },
    {
      key: "approval_type",
      header: "Type",
      render: (row: SalesAttendanceApproval) => (
        <Badge
          variant="outline"
          className={`text-xs font-medium ${
            row.approval_type === "check_in"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {row.approval_type_display || (row.approval_type === "check_in" ? "Check In" : "Check Out")}
        </Badge>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (row: SalesAttendanceApproval) => <span className="text-xs">{row.date}</span>,
    },
    {
      key: "captured_at",
      header: "Captured At",
      render: (row: SalesAttendanceApproval) => (
        <span className="text-xs font-mono">{formatDateTime(row.captured_at)}</span>
      ),
    },
    {
      key: "location",
      header: "Location",
      render: (row: SalesAttendanceApproval) =>
        row.latitude && row.longitude ? (
          <a
            href={`https://www.google.com/maps?q=${row.latitude},${row.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <MapPin className="w-3.5 h-3.5" /> View Map
          </a>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
    {
      key: "status",
      header: "Status",
      render: (row: SalesAttendanceApproval) => (
        <div className="flex flex-col gap-1 items-start">
          <Badge
            variant="outline"
            className={`text-xs font-semibold ${STATUS_STYLES[row.status] || "bg-muted text-muted-foreground"}`}
          >
            {row.status_display || row.status}
          </Badge>
          {row.status === "cmo_approved" && row.cmo_approved_by_name && (
            <span className="text-[11px] text-muted-foreground">by {row.cmo_approved_by_name}</span>
          )}
          {row.status === "approved" && row.approved_by_name && (
            <span className="text-[11px] text-muted-foreground">by {row.approved_by_name}</span>
          )}
          {row.status === "rejected" && (
            <span
              className="text-[11px] text-red-600 max-w-[180px] truncate"
              title={row.rejection_reason || ""}
            >
              {row.rejection_reason || (row.rejected_by_name ? `by ${row.rejected_by_name}` : "")}
            </span>
          )}
        </div>
      ),
    },
    ...(canAct
      ? [
          {
            key: "action",
            header: "Action",
            className: "text-right",
            render: (row: SalesAttendanceApproval) => {
              const busy = actionId === row.id;
              const showApprove = canApproveRow(row);
              const showReject = canRejectRow(row);
              if (!showApprove && !showReject) {
                return <span className="text-xs text-muted-foreground">—</span>;
              }
              return (
                <div className="flex justify-end gap-2">
                  {showApprove && (
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => handleApprove(row)}
                      className="h-8 text-xs bg-green-600 hover:bg-green-700 text-white"
                    >
                      {busy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5 mr-1" />
                          {isCMO ? "Approve" : "Final Approve"}
                        </>
                      )}
                    </Button>
                  )}
                  {showReject && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setRejectTarget(row);
                        setRejectReason("");
                        setRejectError(undefined);
                      }}
                      className="h-8 text-xs border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <X className="w-3.5 h-3.5 mr-1" /> Reject
                    </Button>
                  )}
                </div>
              );
            },
          } as DataTableColumn<any>,
        ]
      : []),
  ];

  const resetFilters = () => {
    clearPersistedFilters(storageKey);
    setFilters(defaultFilters);
    fetchApprovals(defaultFilters);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap gap-3 items-end">
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select
            value={filters.status}
            onValueChange={(v) => setFilters((p) => ({ ...p, status: v }))}
          >
            <SelectTrigger className="h-9 text-sm w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="cmo_approved">CMO Approved</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Type</Label>
          <Select
            value={filters.approval_type}
            onValueChange={(v) => setFilters((p) => ({ ...p, approval_type: v }))}
          >
            <SelectTrigger className="h-9 text-sm w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All Types</SelectItem>
              <SelectItem value="check_in">Check In</SelectItem>
              <SelectItem value="check_out">Check Out</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Date</Label>
          <Input
            type="date"
            className="h-9 text-sm w-40"
            value={filters.date}
            onChange={(e) => setFilters((p) => ({ ...p, date: e.target.value }))}
          />
        </div>
        <Button
          onClick={() => fetchApprovals()}
          className="h-9 bg-primary hover:bg-primary/90 text-primary-foreground text-sm"
        >
          Apply
        </Button>
        <Button variant="outline" className="h-9 text-sm" onClick={resetFilters}>
          <RotateCcw className="w-3 h-3 mr-1" />
          Reset
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        searchable={false}
        exportable={false}
        loading={loading}
        emptyTitle="No selfie attendance requests found."
      />

      {/* Selfie preview */}
      <Dialog open={!!previewUrl} onOpenChange={(o) => !o && setPreviewUrl(null)}>
        <DialogContent className="max-w-lg p-3">
          <DialogHeader className="px-2 pt-1">
            <DialogTitle className="text-sm">Selfie Preview</DialogTitle>
          </DialogHeader>
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Selfie preview"
              className="w-full max-h-[70vh] object-contain rounded-lg"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Reject dialog */}
      <Dialog
        open={!!rejectTarget}
        onOpenChange={(o) => {
          if (!o) {
            setRejectTarget(null);
            setRejectReason("");
            setRejectError(undefined);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Selfie Attendance</DialogTitle>
            <DialogDescription>
              {rejectTarget?.user_name} —{" "}
              {rejectTarget?.approval_type_display ||
                (rejectTarget?.approval_type === "check_in" ? "Check In" : "Check Out")}{" "}
              on {rejectTarget?.date}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label className="text-xs">Rejection Reason *</Label>
            <Textarea
              rows={3}
              maxLength={500}
              value={rejectReason}
              onChange={(e) => {
                setRejectReason(e.target.value);
                setRejectError(undefined);
              }}
              placeholder="e.g. Selfie is unclear"
              className={errorInputClass(Boolean(rejectError), "resize-none")}
            />
            <FieldError message={rejectError} />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
                setRejectError(undefined);
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={actionId === rejectTarget?.id}
              onClick={handleReject}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {actionId === rejectTarget?.id ? (
                <Loader2 className="w-4 h-4 animate-spin mr-1" />
              ) : (
                <X className="w-4 h-4 mr-1" />
              )}
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
