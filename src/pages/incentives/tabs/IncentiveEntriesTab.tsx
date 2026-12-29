import { useCallback, useEffect, useState } from "react";
import {
  Calculator,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  RefreshCw,
  Search,
  X,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { incentiveService } from "@/service/incentiveService";
import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import type {
  IncentiveEntry,
  IncentiveEntryStatus,
  IncentiveRoleType,
  IncentiveSchool,
  IncentiveSource,
} from "@/types/incentives";
import {
  ENTRY_STATUS_META,
  extractApiError,
  formatINR,
  MONTH_OPTIONS,
  ROLE_TYPE_LABELS,
} from "../components/incentiveUtils";

interface IncentiveEntriesTabProps {
  isSuperAdmin: boolean;
  onDataChanged?: () => void;
}

interface StaffUserOption {
  id: string;
  full_name?: string;
  name?: string;
  email?: string;
  role?: string;
}

interface StudentOption {
  id: string;
  full_name?: string;
  admission_number?: string;
}

export default function IncentiveEntriesTab({
  isSuperAdmin,
  onDataChanged,
}: IncentiveEntriesTabProps) {
  const toast = useToast();
  const { user } = useAuth();

  const storageKey = getFilterStorageKey("incentives_entries", user?.id);
  const pageStorageKey = `${storageKey}:page`;
  const persistedFilters = loadPersistedFilters(storageKey, {
    search: "",
    statusFilter: "all",
    roleFilter: "all",
    sourceFilter: "all",
    paidFilter: "all",
    payoutMonth: "all",
    payoutYear: "all",
  });
  const persistedPage = loadPersistedFilters(pageStorageKey, { page: 1 }).page;

  const [entries, setEntries] = useState<IncentiveEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState<number>(() =>
    Number.isFinite(Number(persistedPage)) && Number(persistedPage) >= 1
      ? Number(persistedPage)
      : 1
  );
  const pageSize = 25;
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState(persistedFilters.search);
  const [statusFilter, setStatusFilter] = useState(persistedFilters.statusFilter);
  const [roleFilter, setRoleFilter] = useState(persistedFilters.roleFilter);
  const [sourceFilter, setSourceFilter] = useState(persistedFilters.sourceFilter);
  const [paidFilter, setPaidFilter] = useState(persistedFilters.paidFilter);
  const [payoutMonth, setPayoutMonth] = useState(persistedFilters.payoutMonth);
  const [payoutYear, setPayoutYear] = useState(persistedFilters.payoutYear);

  useEffect(() => {
    savePersistedFilters(storageKey, {
      search,
      statusFilter,
      roleFilter,
      sourceFilter,
      paidFilter,
      payoutMonth,
      payoutYear,
    });
  }, [
    storageKey,
    search,
    statusFilter,
    roleFilter,
    sourceFilter,
    paidFilter,
    payoutMonth,
    payoutYear,
  ]);

  useEffect(() => {
    savePersistedFilters(pageStorageKey, { page });
  }, [pageStorageKey, page]);

  // Dropdown references
  const [sources, setSources] = useState<IncentiveSource[]>([]);
  const [schools, setSchools] = useState<IncentiveSchool[]>([]);
  const [users, setUsers] = useState<StaffUserOption[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDialog, setBulkDialog] = useState<"approve" | "reject" | null>(null);
  const [bulkNotes, setBulkNotes] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);

  // Single Entry Review / Override dialogs
  const [editingEntry, setEditingEntry] = useState<IncentiveEntry | null>(null);
  const [editRecipientUser, setEditRecipientUser] = useState<string>("none");
  const [editSchool, setEditSchool] = useState<string>("none");
  const [editSchoolManual, setEditSchoolManual] = useState<string>("");
  const [editAmount, setEditAmount] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [reviewTarget, setReviewTarget] = useState<{
    entry: IncentiveEntry;
    action: "approve" | "reject";
  } | null>(null);
  const [reviewText, setReviewText] = useState("");
  const [reviewing, setReviewing] = useState(false);

  // Manual Calculate dialog
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcStudentId, setCalcStudentId] = useState("");
  const [calcForce, setCalcForce] = useState(false);
  const [calculating, setCalculating] = useState(false);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await incentiveService.listEntries({
        search: search.trim() || undefined,
        status: statusFilter,
        role_type: roleFilter,
        source: sourceFilter,
        is_paid: paidFilter === "all" ? undefined : paidFilter === "paid",
        payout_month: payoutMonth,
        payout_year: payoutYear,
        page,
        page_size: pageSize,
      });
      setEntries(res.data || []);
      setTotalCount(res.count || 0);
      setSelectedIds([]);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load incentive entries."));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, roleFilter, sourceFilter, paidFilter, payoutMonth, payoutYear, page, toast]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    const loadRefs = async () => {
      try {
        const raw = localStorage.getItem("Insight_Login_Data");
        const token = raw ? JSON.parse(raw)?.access : "";
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const baseURL = import.meta.env.VITE_APP_BASE_URL || "";

        const [srcRes, schRes, usrRes] = await Promise.all([
          incentiveService.listSources({ page_size: 100 }),
          incentiveService.listSchools({ page_size: 100 }),
          axiosRequest({ baseURL, method: "GET", url: API.USERS.LIST, headers }),
        ]);

        setSources(srcRes.data || []);
        setSchools(schRes.data || []);
        const uList = usrRes.data?.results || usrRes.data?.data || usrRes.data || [];
        setUsers(Array.isArray(uList) ? uList : []);
      } catch {
        // Non-blocking
      }
    };
    loadRefs();
  }, []);

  useEffect(() => {
    if (!calcOpen || students.length > 0) return;
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    axiosRequest({
      baseURL: import.meta.env.VITE_APP_BASE_URL || "",
      method: "GET",
      url: `${API.STUDENTS.LIST}?page_size=100`,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => {
        const list = res.data?.data || res.data?.results || res.data || [];
        setStudents(Array.isArray(list) ? list : []);
      })
      .catch(() => {});
  }, [calcOpen, students.length]);

  const pendingOnPage = entries.filter((e) => e.status === "pending_approval");
  const allPendingSelected =
    pendingOnPage.length > 0 && pendingOnPage.every((e) => selectedIds.includes(e.id));

  const toggleSelectAllPending = (checked: boolean) => {
    if (checked) {
      setSelectedIds(pendingOnPage.map((e) => e.id));
    } else {
      setSelectedIds([]);
    }
  };

  const toggleSelectOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => (checked ? [...prev, id] : prev.filter((item) => item !== id)));
  };

  const openEditDialog = (entry: IncentiveEntry) => {
    setEditingEntry(entry);
    setEditRecipientUser(entry.recipient_user || "none");
    setEditSchool(entry.school || "none");
    setEditSchoolManual(entry.school_name_manual || "");
    setEditAmount(String(entry.amount ?? ""));
    setEditNotes(entry.review_notes || "");
  };

  const handleSaveOverride = async () => {
    if (!editingEntry) return;
    const numericAmount = Number(editAmount);
    if (editAmount === "" || Number.isNaN(numericAmount) || numericAmount < 0) {
      toast.error("Please enter a valid non-negative incentive amount.");
      return;
    }

    setSavingEdit(true);
    try {
      const payload: {
        recipient_user?: string | null;
        school?: string | null;
        school_name_manual?: string;
        amount?: string;
        review_notes?: string;
      } = {
        amount: numericAmount.toFixed(2),
        review_notes: editNotes.trim(),
      };
      if (editingEntry.role_type === "school") {
        payload.school = editSchool === "none" ? null : editSchool;
        payload.school_name_manual = editSchoolManual.trim();
      } else {
        payload.recipient_user = editRecipientUser === "none" ? null : editRecipientUser;
      }

      const updated = await incentiveService.updateEntry(editingEntry.id, payload);
      setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      toast.success("Incentive entry updated.");
      setEditingEntry(null);
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update incentive entry."));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleSingleReview = async () => {
    if (!reviewTarget) return;
    if (reviewTarget.action === "reject" && !reviewText.trim()) {
      toast.error("Please enter a rejection reason.");
      return;
    }

    setReviewing(true);
    try {
      if (reviewTarget.action === "approve") {
        await incentiveService.approveEntry(reviewTarget.entry.id, {
          review_notes: reviewText.trim() || undefined,
        });
        toast.success("Incentive entry approved and scheduled for 13th-month payout.");
      } else {
        await incentiveService.rejectEntry(reviewTarget.entry.id, {
          rejection_reason: reviewText.trim(),
        });
        toast.success("Incentive entry rejected.");
      }
      setReviewTarget(null);
      setReviewText("");
      loadEntries();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Review action failed."));
    } finally {
      setReviewing(false);
    }
  };

  const handleBulkReview = async () => {
    if (!bulkDialog || selectedIds.length === 0) return;
    if (bulkDialog === "reject" && !bulkNotes.trim()) {
      toast.error("Please enter a rejection reason for bulk rejection.");
      return;
    }

    setBulkLoading(true);
    try {
      const res = await incentiveService.bulkReviewEntries({
        action: bulkDialog,
        entry_ids: selectedIds,
        review_notes: bulkDialog === "approve" ? bulkNotes.trim() || undefined : undefined,
        rejection_reason: bulkDialog === "reject" ? bulkNotes.trim() : undefined,
      });
      toast.success(res.message || `${res.count} entry(s) updated.`);
      setBulkDialog(null);
      setBulkNotes("");
      loadEntries();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Bulk review failed."));
    } finally {
      setBulkLoading(false);
    }
  };

  const handleCalculateForStudent = async () => {
    if (!calcStudentId.trim()) {
      toast.error("Please select or enter a student ID.");
      return;
    }
    setCalculating(true);
    try {
      const res = await incentiveService.calculateForStudent(calcStudentId.trim(), calcForce);
      toast.success(res.message || `Generated ${res.count} incentive entry(s).`);
      setCalcOpen(false);
      setCalcStudentId("");
      setCalcForce(false);
      loadEntries();
      onDataChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Failed to calculate incentives."));
    } finally {
      setCalculating(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - 1 + i);

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search student, admission, recipient, source..."
                className="pl-9 h-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSuperAdmin && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setCalcOpen(true)}
                  className="gap-1.5 h-9 text-xs"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  Calculate for Student
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={loadEntries} disabled={loading} className="h-9">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {(Object.keys(ENTRY_STATUS_META) as IncentiveEntryStatus[]).map((st) => (
                  <SelectItem key={st} value={st}>
                    {ENTRY_STATUS_META[st].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={roleFilter}
              onValueChange={(v) => {
                setRoleFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {(Object.keys(ROLE_TYPE_LABELS) as IncentiveRoleType[]).map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_TYPE_LABELS[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={sourceFilter}
              onValueChange={(v) => {
                setSourceFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Source" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Sources</SelectItem>
                {sources.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={payoutMonth}
              onValueChange={(v) => {
                setPayoutMonth(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Payout Month" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Months</SelectItem>
                {MONTH_OPTIONS.map((m) => (
                  <SelectItem key={m.value} value={String(m.value)}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={payoutYear}
              onValueChange={(v) => {
                setPayoutYear(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Payout Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={paidFilter}
              onValueChange={(v) => {
                setPaidFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Paid State" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Paid & Unpaid</SelectItem>
                <SelectItem value="paid">Paid Only</SelectItem>
                <SelectItem value="unpaid">Unpaid Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Action Bar */}
      {isSuperAdmin && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200">
          <span className="text-xs font-semibold text-amber-950">
            {selectedIds.length} pending entry(s) selected
          </span>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                setBulkNotes("");
                setBulkDialog("approve");
              }}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approve Selected
            </Button>
            <Button
              size="sm"
              variant="destructive"
              className="h-8 text-xs gap-1"
              onClick={() => {
                setBulkNotes("");
                setBulkDialog("reject");
              }}
            >
              <XCircle className="w-3.5 h-3.5" />
              Reject Selected
            </Button>
          </div>
        </div>
      )}

      {/* Entries Table */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Incentive Entries ({totalCount})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-sm text-muted-foreground">Loading entries...</div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No incentive entries found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    {isSuperAdmin && (
                      <th className="py-2.5 pr-3 w-8">
                        <Checkbox
                          checked={allPendingSelected}
                          onCheckedChange={(c) => toggleSelectAllPending(Boolean(c))}
                          disabled={pendingOnPage.length === 0}
                        />
                      </th>
                    )}
                    <th className="py-2.5 pr-4">Student</th>
                    <th className="py-2.5 pr-4">Source / Branch</th>
                    <th className="py-2.5 pr-4">Role & Recipient</th>
                    <th className="py-2.5 pr-4">Cycle / 13th Month</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Status</th>
                    {isSuperAdmin && <th className="py-2.5 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {entries.map((entry) => {
                    const meta = ENTRY_STATUS_META[entry.status];
                    const isPending = entry.status === "pending_approval";
                    return (
                      <tr key={entry.id} className="hover:bg-muted/30">
                        {isSuperAdmin && (
                          <td className="py-3 pr-3 align-top">
                            <Checkbox
                              checked={selectedIds.includes(entry.id)}
                              disabled={!isPending}
                              onCheckedChange={(c) => toggleSelectOne(entry.id, Boolean(c))}
                            />
                          </td>
                        )}
                        <td className="py-3 pr-4 align-top">
                          <div className="font-medium text-foreground">{entry.student_name}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {entry.admission_number || entry.admission_code || "—"}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Earned: {entry.earned_date}
                          </div>
                        </td>
                        <td className="py-3 pr-4 align-top">
                          <div className="font-medium text-foreground">{entry.source_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {entry.branch_name || "—"}
                          </div>
                        </td>
                        <td className="py-3 pr-4 align-top">
                          <Badge variant="outline" className="text-[10px] mb-1">
                            {entry.role_type_display || ROLE_TYPE_LABELS[entry.role_type]} ({entry.percentage}%)
                          </Badge>
                          <div className="text-xs font-medium text-foreground">
                            {entry.recipient_display_name ||
                              entry.recipient_user_name ||
                              entry.school_name ||
                              entry.school_name_manual || (
                                <span className="text-amber-700 italic">Unassigned</span>
                              )}
                          </div>
                          {entry.recipient_joining_date && (
                            <div className="text-[11px] text-muted-foreground">
                              Joined: {entry.recipient_joining_date}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4 align-top text-xs">
                          {entry.role_type === "school" ? (
                            <span className="text-muted-foreground">Manual School Settlement</span>
                          ) : (
                            <>
                              <div className="font-medium text-foreground">
                                {entry.payout_month_label || "Pending Cycle"}
                              </div>
                              {entry.cycle_start_date && entry.cycle_end_date && (
                                <div className="text-[11px] text-muted-foreground">
                                  {entry.cycle_start_date} → {entry.cycle_end_date}
                                </div>
                              )}
                            </>
                          )}
                        </td>
                        <td className="py-3 pr-4 align-top font-mono">
                          <div className="font-semibold text-foreground">{formatINR(entry.amount)}</div>
                          {(entry.commission_amount !== undefined || entry.distributable_amount !== undefined) && (
                            <div className="text-[10px] text-muted-foreground mt-0.5 space-y-0.5">
                              {entry.commission_amount !== undefined && (
                                <div>Comm: {formatINR(entry.commission_amount)}</div>
                              )}
                              {entry.distributable_amount !== undefined && (
                                <div>Dist: {formatINR(entry.distributable_amount)}</div>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4 align-top">
                          <Badge variant="outline" className={`text-[11px] ${meta?.badgeClass || ""}`}>
                            {entry.status_display || meta?.label || entry.status}
                          </Badge>
                          {entry.rejection_reason && (
                            <p className="text-[11px] text-destructive mt-1 max-w-[180px]">
                              {entry.rejection_reason}
                            </p>
                          )}
                          {entry.payment_reference && (
                            <p className="text-[11px] text-muted-foreground mt-1 font-mono">
                              Ref: {entry.payment_reference}
                            </p>
                          )}
                        </td>
                        {isSuperAdmin && (
                          <td className="py-3 align-top text-right whitespace-nowrap">
                            {isPending ? (
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0"
                                  title="Override recipient, school, or amount"
                                  onClick={() => openEditDialog(entry)}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                                  title="Approve"
                                  onClick={() => {
                                    setReviewText("");
                                    setReviewTarget({ entry, action: "approve" });
                                  }}
                                >
                                  <Check className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 w-8 p-0 text-destructive hover:bg-red-50"
                                  title="Reject"
                                  onClick={() => {
                                    setReviewText("");
                                    setReviewTarget({ entry, action: "reject" });
                                  }}
                                >
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {entry.reviewed_by_name ? `By ${entry.reviewed_by_name}` : "—"}
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 mt-4 border-t border-border text-xs text-muted-foreground">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit / Override Pending Entry Dialog */}
      <Dialog open={!!editingEntry} onOpenChange={(o) => !o && setEditingEntry(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Override Incentive Entry</DialogTitle>
            <DialogDescription>
              Adjust recipient, school, or amount before approval. Changing recipient recalculates the 13th-month cycle from their joining date.
            </DialogDescription>
          </DialogHeader>
          {editingEntry && (
            <div className="space-y-4 py-2">
              {editingEntry.role_type === "school" ? (
                <>
                  <div className="space-y-1.5">
                    <Label>Partner School</Label>
                    <Select value={editSchool} onValueChange={setEditSchool}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select School" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None (Manual Name)</SelectItem>
                        {schools.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.name} ({s.city})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Manual School Name (Fallback)</Label>
                    <Input
                      value={editSchoolManual}
                      onChange={(e) => setEditSchoolManual(e.target.value)}
                      placeholder="e.g. New Horizon School"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-1.5">
                  <Label>Recipient Staff ({ROLE_TYPE_LABELS[editingEntry.role_type]})</Label>
                  <Select value={editRecipientUser} onValueChange={setEditRecipientUser}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Staff Member" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Unassigned</SelectItem>
                      {users.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.full_name || u.name || u.email || u.id}
                          {u.role ? ` (${u.role.replace(/_/g, " ")})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Amount (₹)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Review Notes</Label>
                <Textarea
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Optional reason for override..."
                  rows={2}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingEntry(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveOverride} disabled={savingEdit}>
              {savingEdit ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve / Reject Single Entry Dialog */}
      <Dialog open={!!reviewTarget} onOpenChange={(o) => !o && setReviewTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {reviewTarget?.action === "approve" ? "Approve Incentive Entry" : "Reject Incentive Entry"}
            </DialogTitle>
            <DialogDescription>
              {reviewTarget?.entry.student_name} ·{" "}
              {reviewTarget ? formatINR(reviewTarget.entry.amount) : ""} (
              {reviewTarget?.entry.role_type_display})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>
              {reviewTarget?.action === "approve" ? "Review Notes (Optional)" : "Rejection Reason *"}
            </Label>
            <Textarea
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder={
                reviewTarget?.action === "approve"
                  ? "Verified admission and source..."
                  : "Enter reason for rejecting this entry..."
              }
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button
              variant={reviewTarget?.action === "reject" ? "destructive" : "default"}
              onClick={handleSingleReview}
              disabled={reviewing}
            >
              {reviewing && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
              {reviewTarget?.action === "approve" ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Approve / Reject Dialog */}
      <Dialog open={!!bulkDialog} onOpenChange={(o) => !o && setBulkDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {bulkDialog === "approve"
                ? `Approve ${selectedIds.length} Entry(s)`
                : `Reject ${selectedIds.length} Entry(s)`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>
              {bulkDialog === "approve" ? "Review Notes (Optional)" : "Rejection Reason *"}
            </Label>
            <Textarea
              value={bulkNotes}
              onChange={(e) => setBulkNotes(e.target.value)}
              placeholder={
                bulkDialog === "approve"
                  ? "Bulk approved after verification..."
                  : "Reason for rejecting selected entries..."
              }
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkDialog(null)}>
              Cancel
            </Button>
            <Button
              variant={bulkDialog === "reject" ? "destructive" : "default"}
              onClick={handleBulkReview}
              disabled={bulkLoading}
            >
              {bulkLoading && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manual Calculate for Student Dialog */}
      <Dialog open={calcOpen} onOpenChange={setCalcOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Calculate Incentives for Student</DialogTitle>
            <DialogDescription>
              Manually generate (or recalculate pending) incentive entries for an enrolled student.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Select Enrolled Student</Label>
              <Select value={calcStudentId} onValueChange={setCalcStudentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a student..." />
                </SelectTrigger>
                <SelectContent>
                  {students.map((st) => (
                    <SelectItem key={st.id} value={st.id}>
                      {st.full_name || st.id}
                      {st.admission_number ? ` (${st.admission_number})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Or Paste Student UUID</Label>
              <Input
                value={calcStudentId}
                onChange={(e) => setCalcStudentId(e.target.value)}
                placeholder="UUID..."
                className="font-mono text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <Checkbox checked={calcForce} onCheckedChange={(c) => setCalcForce(Boolean(c))} />
              <span>Force recalculate existing pending entries</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCalcOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCalculateForStudent} disabled={calculating}>
              {calculating && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
              Calculate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
