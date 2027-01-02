import { useCallback, useEffect, useState } from "react";
import { Award, CheckCircle2, Clock, Loader2, RefreshCw, Search, X, XCircle } from "lucide-react";
import { scholarshipService } from "@/service/scholarshipService";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  clearPersistedFilters,
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import type {
  LeadScholarship,
  ScholarshipCriterion,
  ScholarshipListSummary,
} from "@/types/crm";
import { TableSkeleton } from "@/components/common/Skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

const DEFAULT_FILTERS = {
  status: "all",
  search: "",
};

/**
 * Displays lead scholarship requests with status summary and Super Admin approve/reject workflows.
 */
export default function ScholarshipsTab() {
  const { user } = useAuth();
  const toast = useToast();
  const isSuperAdmin = user?.role === "super_admin";

  const storageKey = getFilterStorageKey("crm_scholarships", user?.id);
  const [filters, setFilters] = useState(() => loadPersistedFilters(storageKey, DEFAULT_FILTERS));
  const [summary, setSummary] = useState<ScholarshipListSummary>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [items, setItems] = useState<LeadScholarship[]>([]);
  const [criteria, setCriteria] = useState<ScholarshipCriterion[]>([]);
  const [loading, setLoading] = useState(true);

  const [approveTarget, setApproveTarget] = useState<LeadScholarship | null>(null);
  const [approveForm, setApproveForm] = useState({
    scholarship_1_criteria: "",
    scholarship_1_amount: "",
    scholarship_2_criteria: "",
    scholarship_2_amount: "",
    student_reference_name: "",
    review_note: "",
  });
  const [rejectTarget, setRejectTarget] = useState<LeadScholarship | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [detailTarget, setDetailTarget] = useState<LeadScholarship | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    savePersistedFilters(storageKey, filters);
  }, [storageKey, filters]);

  const fetchList = useCallback(async (active = filters) => {
    setLoading(true);
    try {
      const res = await scholarshipService.listScholarships(active);
      setSummary(res.summary);
      setItems(res.data);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to load scholarship requests.");
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    fetchList(filters);
  }, [filters.status]);

  useEffect(() => {
    if (!isSuperAdmin) return;
    scholarshipService
      .getCriteria()
      .then((res) => setCriteria(res.data))
      .catch(() => {});
  }, [isSuperAdmin]);

  const openApprove = (item: LeadScholarship) => {
    setApproveTarget(item);
    setApproveForm({
      scholarship_1_criteria: item.scholarship_1_criteria || "",
      scholarship_1_amount: item.scholarship_1_amount != null ? String(item.scholarship_1_amount) : "",
      scholarship_2_criteria: item.scholarship_2_criteria || "",
      scholarship_2_amount:
        item.scholarship_2_amount != null && Number(item.scholarship_2_amount) > 0
          ? String(item.scholarship_2_amount)
          : "",
      student_reference_name: item.student_reference_name || "",
      review_note: "",
    });
  };

  const handleApprove = async () => {
    if (!approveTarget) return;
    const c1 = approveForm.scholarship_1_criteria;
    const c2 = approveForm.scholarship_2_criteria;
    const a1 = approveForm.scholarship_1_amount.trim() ? Number(approveForm.scholarship_1_amount) : 0;
    const a2 = approveForm.scholarship_2_amount.trim() ? Number(approveForm.scholarship_2_amount) : 0;

    if (c1 && c2 && c1 === c2) {
      toast.error("Criteria 1 and 2 must be distinct.");
      return;
    }
    if ((c1 && a1 <= 0) || (c2 && a2 <= 0)) {
      toast.error("Enter a positive amount for every selected criterion.");
      return;
    }
    const needsRefName = c1 === "student_reference" || c2 === "student_reference";
    if (needsRefName && !approveForm.student_reference_name.trim()) {
      toast.error("Referring student's name is required for Student's Reference.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, any> = {
        review_note: approveForm.review_note.trim(),
      };
      if (c1) {
        payload.scholarship_1_criteria = c1;
        payload.scholarship_1_amount = a1;
      }
      if (c2) {
        payload.scholarship_2_criteria = c2;
        payload.scholarship_2_amount = a2;
      } else {
        payload.scholarship_2_criteria = "";
        payload.scholarship_2_amount = 0;
      }
      if (needsRefName) {
        payload.student_reference_name = approveForm.student_reference_name.trim();
      }
      const res = await scholarshipService.approveScholarship(approveTarget.id, payload);
      toast.success(res.message || "Scholarship approved successfully.");
      setApproveTarget(null);
      fetchList(filters);
    } catch (err: any) {
      const apiErr = err?.response?.data;
      const msg =
        apiErr?.message ||
        (apiErr?.errors ? Object.values(apiErr.errors).flat().join(" ") : null) ||
        "Failed to approve scholarship.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setSubmitting(true);
    try {
      const res = await scholarshipService.rejectScholarship(rejectTarget.id, rejectNote.trim());
      toast.success(res.message || "Scholarship request rejected.");
      setRejectTarget(null);
      setRejectNote("");
      fetchList(filters);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to reject scholarship.");
    } finally {
      setSubmitting(false);
    }
  };

  const needsApproveRefName =
    approveForm.scholarship_1_criteria === "student_reference" ||
    approveForm.scholarship_2_criteria === "student_reference";

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-slate-100 text-slate-700">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">Total</p>
            <p className="text-xl font-bold tabular-nums">{summary.total}</p>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-amber-100 text-amber-700">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">Pending</p>
            <p className="text-xl font-bold tabular-nums text-amber-700">{summary.pending}</p>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">Approved</p>
            <p className="text-xl font-bold tabular-nums text-emerald-700">{summary.approved}</p>
          </div>
        </div>
        <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-red-100 text-red-700">
            <XCircle className="w-4 h-4" />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground font-medium">Rejected</p>
            <p className="text-xl font-bold tabular-nums text-red-700">{summary.rejected}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-xl p-4 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
          <Label className="text-xs text-muted-foreground">Search</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Lead name, phone, referring student, note..."
              className="pl-9 h-9 text-sm"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && fetchList(filters)}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select
            value={filters.status}
            onValueChange={(val) => setFilters((f) => ({ ...f, status: val }))}
          >
            <SelectTrigger className="h-9 text-sm w-40">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button className="h-9 text-sm" onClick={() => fetchList(filters)}>
          Apply
        </Button>
        <Button
          variant="outline"
          className="h-9 text-sm"
          onClick={() => {
            clearPersistedFilters(storageKey);
            setFilters(DEFAULT_FILTERS);
            fetchList(DEFAULT_FILTERS);
          }}
        >
          <X className="w-3.5 h-3.5 mr-1" /> Clear
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          onClick={() => fetchList(filters)}
          disabled={loading}
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton columns={7} rows={5} className="mt-0" />
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Lead</th>
                <th className="px-4 py-3 text-left font-medium">Course / Branch</th>
                <th className="px-4 py-3 text-left font-medium">Criteria</th>
                <th className="px-4 py-3 text-right font-medium">Requested</th>
                <th className="px-4 py-3 text-right font-medium">Applied</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Requested By</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-muted-foreground text-sm">
                    No scholarship requests found.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-border/50 last:border-0 hover:bg-muted/20 cursor-pointer"
                    onClick={() => setDetailTarget(item)}
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium">{item.lead_name || `Lead #${item.lead}`}</div>
                      <div className="text-xs text-muted-foreground">{item.lead_phone || item.admission_code || ""}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div>{item.lead_course_display || item.lead_course || "—"}</div>
                      <div className="text-muted-foreground">{item.lead_branch_name || ""}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="space-y-0.5">
                        {item.scholarship_1_criteria_display && (
                          <div>
                            {item.scholarship_1_criteria_display} ({formatCurrency(Number(item.scholarship_1_amount || 0))})
                          </div>
                        )}
                        {item.scholarship_2_criteria_display && (
                          <div>
                            {item.scholarship_2_criteria_display} ({formatCurrency(Number(item.scholarship_2_amount || 0))})
                          </div>
                        )}
                        {item.student_reference_name && (
                          <div className="text-muted-foreground">
                            Ref: <span className="font-medium text-foreground">{item.student_reference_name}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums">
                      {formatCurrency(Number(item.total_scholarship_amount || 0))}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">
                      {formatCurrency(Number(item.applied_scholarship_amount || 0))}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={`capitalize text-xs ${STATUS_BADGE[item.status] || ""}`}>
                        {item.status_display || item.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div>{item.requested_by_name || "—"}</div>
                      {item.created_at && (
                        <div className="text-muted-foreground">{formatDate(item.created_at)}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      {isSuperAdmin && item.status === "pending" ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() => openApprove(item)}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50"
                            onClick={() => {
                              setRejectTarget(item);
                              setRejectNote("");
                            }}
                          >
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs"
                          onClick={() => setDetailTarget(item)}
                        >
                          View
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Approve Dialog (Super Admin) */}
      <Dialog open={!!approveTarget} onOpenChange={(o) => !o && !submitting && setApproveTarget(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">
              Approve Scholarship — {approveTarget?.lead_name || `Lead #${approveTarget?.lead}`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs text-muted-foreground">Scholarship 1 Criteria</Label>
                <Select
                  value={approveForm.scholarship_1_criteria || "none"}
                  onValueChange={(val) =>
                    setApproveForm((f) => ({ ...f, scholarship_1_criteria: val === "none" ? "" : val }))
                  }
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="Select criterion" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {criteria.map((c) => (
                      <SelectItem
                        key={c.value}
                        value={c.value}
                        disabled={approveForm.scholarship_2_criteria === c.value}
                      >
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Amount (₹)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  className="h-9 text-sm"
                  value={approveForm.scholarship_1_amount}
                  onChange={(e) => setApproveForm((f) => ({ ...f, scholarship_1_amount: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2 space-y-1">
                <Label className="text-xs text-muted-foreground">Scholarship 2 Criteria</Label>
                <Select
                  value={approveForm.scholarship_2_criteria || "none"}
                  onValueChange={(val) =>
                    setApproveForm((f) => ({ ...f, scholarship_2_criteria: val === "none" ? "" : val }))
                  }
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="Select 2nd criterion" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {criteria.map((c) => (
                      <SelectItem
                        key={c.value}
                        value={c.value}
                        disabled={approveForm.scholarship_1_criteria === c.value}
                      >
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Amount (₹)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  className="h-9 text-sm"
                  value={approveForm.scholarship_2_amount}
                  onChange={(e) => setApproveForm((f) => ({ ...f, scholarship_2_amount: e.target.value }))}
                />
              </div>
            </div>

            {needsApproveRefName && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Referring Student&apos;s Name *</Label>
                <Input
                  className="h-9 text-sm"
                  value={approveForm.student_reference_name}
                  onChange={(e) => setApproveForm((f) => ({ ...f, student_reference_name: e.target.value }))}
                />
              </div>
            )}

            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Review Note (Optional)</Label>
              <Textarea
                rows={3}
                placeholder="e.g. Verified marksheet and student reference"
                value={approveForm.review_note}
                onChange={(e) => setApproveForm((f) => ({ ...f, review_note: e.target.value }))}
              />
            </div>

            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between text-xs text-emerald-900">
              <span className="font-medium">Total Approved Scholarship</span>
              <span className="font-bold text-sm tabular-nums">
                {formatCurrency(
                  (Number(approveForm.scholarship_1_amount) || 0) +
                    (Number(approveForm.scholarship_2_amount) || 0)
                )}
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveTarget(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={handleApprove}
              disabled={submitting}
            >
              {submitting ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : null}
              Approve &amp; Apply
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog (Super Admin) */}
      <Dialog open={!!rejectTarget} onOpenChange={(o) => !o && !submitting && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">
              Reject Scholarship — {rejectTarget?.lead_name || `Lead #${rejectTarget?.lead}`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label className="text-xs text-muted-foreground">Reason / Review Note (Optional)</Label>
            <Textarea
              rows={3}
              placeholder="e.g. Marksheet does not qualify"
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={submitting}>
              {submitting ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : null}
              Reject Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={!!detailTarget} onOpenChange={(o) => !o && setDetailTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600" />
              Scholarship Details
            </DialogTitle>
          </DialogHeader>
          {detailTarget && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{detailTarget.lead_name || `Lead #${detailTarget.lead}`}</span>
                <Badge variant="outline" className={`capitalize text-xs ${STATUS_BADGE[detailTarget.status] || ""}`}>
                  {detailTarget.status_display || detailTarget.status}
                </Badge>
              </div>
              <div className="rounded-lg border border-border p-3 space-y-1.5 text-xs">
                {detailTarget.scholarship_1_criteria_display && (
                  <div className="flex justify-between">
                    <span>{detailTarget.scholarship_1_criteria_display}</span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(Number(detailTarget.scholarship_1_amount || 0))}
                    </span>
                  </div>
                )}
                {detailTarget.scholarship_2_criteria_display && (
                  <div className="flex justify-between">
                    <span>{detailTarget.scholarship_2_criteria_display}</span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrency(Number(detailTarget.scholarship_2_amount || 0))}
                    </span>
                  </div>
                )}
                {detailTarget.student_reference_name && (
                  <div className="flex justify-between text-muted-foreground pt-1 border-t border-border/50">
                    <span>Referring Student</span>
                    <span className="font-medium text-foreground">{detailTarget.student_reference_name}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold pt-1.5 border-t border-border">
                  <span>Total Requested</span>
                  <span className="tabular-nums">{formatCurrency(Number(detailTarget.total_scholarship_amount || 0))}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-700">
                  <span>Applied to Fees</span>
                  <span className="tabular-nums">{formatCurrency(Number(detailTarget.applied_scholarship_amount || 0))}</span>
                </div>
              </div>
              {detailTarget.note && (
                <div className="text-xs">
                  <span className="text-muted-foreground block mb-0.5">Counsellor Note</span>
                  <p className="bg-muted/30 rounded-md p-2">{detailTarget.note}</p>
                </div>
              )}
              {detailTarget.review_note && (
                <div className="text-xs">
                  <span className="text-muted-foreground block mb-0.5">
                    Review Note {detailTarget.reviewed_by_name ? `(${detailTarget.reviewed_by_name})` : ""}
                  </span>
                  <p className="bg-muted/30 rounded-md p-2">{detailTarget.review_note}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
