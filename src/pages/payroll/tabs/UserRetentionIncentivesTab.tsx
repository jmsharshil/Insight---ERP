import { useEffect, useState, useMemo, useCallback, Fragment } from "react";
import { motion } from "framer-motion";
import {
  Users,
  ShieldCheck,
  Award,
  Wallet,
  Hourglass,
  CheckCircle2,
  BadgeIndianRupee,
  Banknote,
  Search,
  RefreshCw,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ArrowRight,
  Building2,
  Loader2,
  GraduationCap,
} from "lucide-react";
import { incentiveService } from "@/service/incentiveService";
import {
  formatINR,
  ENTRY_STATUS_META,
  extractApiError,
} from "@/pages/incentives/components/incentiveUtils";
import type {
  IncentiveEntryStatus,
  UserRetentionIncentiveDetail,
  UserRetentionIncentiveItem,
  UserRetentionIncentiveStudentEntry,
  UserRetentionIncentiveSummary,
} from "@/types/incentives";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { TableSkeleton } from "@/components/common/Skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SHORT_MONTHS = [
  "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const formatMonthYearLabel = (month?: number | null, year?: number | null) => {
  if (!month || !year) return "—";
  return `${SHORT_MONTHS[Number(month)] || month} ${year}`;
};

const formatDateStr = (dStr?: string | null) => {
  if (!dStr) return "—";
  try {
    const d = new Date(dStr);
    if (isNaN(d.getTime())) return dStr;
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return dStr;
  }
};

const formatRoleLabel = (role?: string | null) => {
  if (!role) return "—";
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatCourseLabel = (course?: string | null) => {
  if (!course) return "—";
  return course.replace(/_/g, " ").toUpperCase();
};

const StudentIncentivesTable = ({
  entries,
  emptyMessage = "No student incentive entries found.",
}: {
  entries: UserRetentionIncentiveStudentEntry[];
  emptyMessage?: string;
}) => {
  if (!entries.length) {
    return (
      <div className="text-center py-10 text-muted-foreground text-sm">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-white">
      <table className="w-full text-xs text-left min-w-[920px]">
        <thead className="bg-muted/40 border-b border-border">
          <tr>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">Earned Date</th>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">Student & Admission</th>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">Course</th>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">Source / School</th>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">Role</th>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">Pool / Comm / Dist</th>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">Share %</th>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">Payout</th>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap">Status</th>
            <th className="px-3 py-2 font-medium text-muted-foreground whitespace-nowrap text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/50">
          {entries.map((entry) => {
            const statusMeta = ENTRY_STATUS_META[entry.status as IncentiveEntryStatus];
            return (
              <tr key={entry.entry_id} className="hover:bg-muted/20 transition-colors">
                <td className="px-3 py-2.5 whitespace-nowrap font-mono text-[11px] text-slate-700">
                  {formatDateStr(entry.earned_date)}
                </td>
                <td className="px-3 py-2.5">
                  <div className="font-semibold text-foreground">{entry.student_name || "—"}</div>
                  {entry.admission_number && (
                    <div className="text-[10px] font-mono text-muted-foreground">
                      {entry.admission_number}
                    </div>
                  )}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <Badge variant="outline" className="text-[10px] py-0 bg-muted/40 text-slate-700">
                    {formatCourseLabel(entry.course)}
                  </Badge>
                </td>
                <td className="px-3 py-2.5">
                  <div className="font-medium text-slate-800 whitespace-nowrap">
                    {entry.source_name || "—"}
                  </div>
                  {entry.school_name && (
                    <div className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                      <Building2 className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate max-w-[160px]">{entry.school_name}</span>
                    </div>
                  )}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <Badge variant="outline" className="text-[10px] py-0 bg-slate-50 text-slate-700 border-slate-200">
                    {entry.role_display || formatRoleLabel(entry.role_type)}
                  </Badge>
                </td>
                <td className="px-3 py-2.5 font-mono text-[10px] whitespace-nowrap space-y-0.5">
                  <div className="text-slate-700">
                    Pool: <span className="font-medium">{formatINR(entry.total_incentive_amount)}</span>
                  </div>
                  <div className="text-amber-700">
                    Comm: {formatINR(entry.commission_amount)}
                  </div>
                  <div className="text-emerald-700">
                    Dist: {formatINR(entry.distributable_amount)}
                  </div>
                </td>
                <td className="px-3 py-2.5 font-mono whitespace-nowrap">
                  {Number(entry.percentage ?? 0).toFixed(2)}%
                </td>
                <td className="px-3 py-2.5 font-mono text-[11px] whitespace-nowrap text-slate-700">
                  {formatMonthYearLabel(entry.payout_month, entry.payout_year)}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <div className="flex items-center gap-1">
                    <Badge
                      variant="outline"
                      className={`text-[10px] py-0 capitalize ${
                        statusMeta?.badgeClass || "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {statusMeta?.label || entry.status?.replace(/_/g, " ") || "—"}
                    </Badge>
                    {entry.is_paid && entry.status !== "paid" && (
                      <Badge
                        variant="outline"
                        className="text-[10px] py-0 bg-emerald-50 text-emerald-700 border-emerald-200"
                      >
                        Paid
                      </Badge>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2.5 font-mono font-semibold text-emerald-700 text-right whitespace-nowrap">
                  {formatINR(entry.amount)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default function UserRetentionIncentivesTab({
  branches = [],
}: {
  branches?: any[];
}) {
  const toast = useToast();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<UserRetentionIncentiveItem[]>([]);
  const [summary, setSummary] = useState<UserRetentionIncentiveSummary | null>(null);

  // Filters
  const storageKey = getFilterStorageKey("payroll_retention_incentives", user?.id);
  const persistedFilters = loadPersistedFilters(storageKey, {
    search: "",
    branchFilter: "all",
    roleFilter: "all",
  });
  const [search, setSearch] = useState(persistedFilters.search);
  const [branchFilter, setBranchFilter] = useState(persistedFilters.branchFilter);
  const [roleFilter, setRoleFilter] = useState(persistedFilters.roleFilter);

  useEffect(() => {
    savePersistedFilters(storageKey, { search, branchFilter, roleFilter });
  }, [storageKey, search, branchFilter, roleFilter]);

  // Detail modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserRetentionIncentiveItem | null>(null);
  const [detailData, setDetailData] = useState<UserRetentionIncentiveDetail | null>(null);
  const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({});

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await incentiveService.getUserRetentionIncentives({
        branch_id: branchFilter !== "all" ? branchFilter : undefined,
      });
      if (res?.success !== false) {
        setItems(Array.isArray(res?.data) ? res.data : []);
        setSummary(res?.summary || null);
      } else {
        toast.error("Failed to load user retention & incentives.");
      }
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load user retention & incentives."));
    } finally {
      setLoading(false);
    }
  }, [branchFilter]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const roleOptions = useMemo(() => {
    const unique = new Set<string>();
    items.forEach((item) => {
      if (item.role) unique.add(item.role);
    });
    return Array.from(unique).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (roleFilter !== "all" && item.role !== roleFilter) return false;
      if (branchFilter !== "all" && item.branch_id !== branchFilter) return false;
      if (!q) return true;
      return (
        item.name?.toLowerCase().includes(q) ||
        item.employee_id?.toLowerCase().includes(q) ||
        item.email?.toLowerCase().includes(q) ||
        item.role?.toLowerCase().includes(q) ||
        item.branch_name?.toLowerCase().includes(q)
      );
    });
  }, [items, search, roleFilter, branchFilter]);

  const handleOpenDetail = async (item: UserRetentionIncentiveItem) => {
    setSelectedUser(item);
    setDetailData(null);
    setCollapsedMonths({});
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const detail = await incentiveService.getUserRetentionIncentiveDetail(item.user_id);
      setDetailData(detail || null);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to load user breakdown."));
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleMonth = (key: string) => {
    setCollapsedMonths((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeDetail = detailData || selectedUser;
  const monthlyBreakdown = detailData?.monthly_breakdown || [];
  const studentBreakdown = detailData?.student_incentive_breakdown || [];

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap gap-3 items-end">
        <div className="flex flex-col gap-1 flex-1 min-w-[220px]">
          <Label className="text-xs text-muted-foreground">Search Employee</Label>
          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, ID, email, or branch..."
              className="h-9 pl-9 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Branch</Label>
          <Select value={branchFilter} onValueChange={setBranchFilter}>
            <SelectTrigger className="h-9 text-sm w-48">
              <SelectValue placeholder="All Branches" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map((b: any) => (
                <SelectItem key={b.id} value={String(b.id)}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Role</Label>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="h-9 text-sm w-44">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              {roleOptions.map((r) => (
                <SelectItem key={r} value={r}>
                  {formatRoleLabel(r)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          variant="outline"
          onClick={fetchList}
          disabled={loading}
          className="h-9 text-sm gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {/* Overall Summary KPIs */}
      {summary && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Total Employees",
                value: String(summary.total_users ?? items.length),
                sub: `${filteredItems.length} shown`,
                icon: Users,
                cls: "bg-blue-50 text-blue-600",
              },
              {
                label: "Retention Balance",
                value: formatINR(summary.total_retention_balance),
                sub: `Deducted ${formatINR(summary.total_retention_deducted)} · Refunded ${formatINR(summary.total_retention_refunded)}`,
                icon: ShieldCheck,
                cls: "bg-amber-50 text-amber-600",
              },
              {
                label: "Total Incentives",
                value: formatINR(summary.total_incentive_amount),
                sub: `Unpaid ${formatINR(summary.total_incentive_unpaid)}`,
                icon: Award,
                cls: "bg-emerald-50 text-emerald-600",
              },
              {
                label: "Combined Pending Total",
                value: formatINR(summary.combined_pending_total),
                sub: "Retention balance + unpaid incentives",
                icon: Wallet,
                cls: "bg-primary/10 text-primary",
              },
            ].map((card, i) => (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-white rounded-xl border border-border p-4 flex items-start gap-3"
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${card.cls}`}
                >
                  <card.icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-bold text-foreground font-mono truncate">
                    {card.value}
                  </div>
                  <div className="text-xs font-medium text-muted-foreground">{card.label}</div>
                  <div className="text-[11px] text-muted-foreground/80 mt-0.5 truncate" title={card.sub}>
                    {card.sub}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              {
                label: "Pending Approval",
                value: formatINR(summary.total_incentive_pending_approval),
                icon: Hourglass,
                cls: "bg-amber-50 text-amber-600",
              },
              {
                label: "Approved (Annual Cycle)",
                value: formatINR(summary.total_incentive_approved),
                icon: CheckCircle2,
                cls: "bg-blue-50 text-blue-600",
              },
              {
                label: "Payable",
                value: formatINR(summary.total_incentive_payable),
                icon: BadgeIndianRupee,
                cls: "bg-purple-50 text-purple-600",
              },
              {
                label: "Paid",
                value: formatINR(summary.total_incentive_paid),
                icon: Banknote,
                cls: "bg-emerald-50 text-emerald-600",
              },
            ].map((card) => (
              <div
                key={card.label}
                className="bg-white rounded-lg border border-border px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-muted-foreground truncate">{card.label}</div>
                  <div className="text-sm font-bold font-mono text-foreground">{card.value}</div>
                </div>
                <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${card.cls}`}>
                  <card.icon className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users Table */}
      {loading ? (
        <TableSkeleton columns={8} rows={5} className="mt-0" />
      ) : (
        <div className="bg-white rounded-xl border border-border overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-semibold text-base text-foreground">
                User-Wise Retention & Incentives
              </h3>
              <p className="text-xs text-muted-foreground">
                Click any employee to view monthly retention history and student-wise incentive breakdown
              </p>
            </div>
            <Badge variant="outline" className="text-xs font-medium bg-muted/40">
              {filteredItems.length} {filteredItems.length === 1 ? "Employee" : "Employees"}
            </Badge>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[1050px]">
              <thead className="bg-muted/40 border-b border-border">
                <tr>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-left whitespace-nowrap">
                    Employee
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-left whitespace-nowrap">
                    Role / Branch
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-left whitespace-nowrap">
                    Retention %
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-left whitespace-nowrap">
                    Retention Balance
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-left whitespace-nowrap">
                    Incentives Breakdown
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-center whitespace-nowrap">
                    Entries
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-right whitespace-nowrap">
                    Combined Pending
                  </th>
                  <th className="px-4 py-3 text-xs font-medium text-muted-foreground text-right whitespace-nowrap">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {!filteredItems.length ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-muted-foreground text-sm">
                      No employee retention or incentive records found.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item, i) => (
                    <motion.tr
                      key={item.user_id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.02 }}
                      onClick={() => handleOpenDetail(item)}
                      className="hover:bg-muted/30 transition-colors cursor-pointer group"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-semibold text-xs flex items-center justify-center shrink-0">
                            {item.name?.slice(0, 2).toUpperCase() || "—"}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-foreground truncate">{item.name}</div>
                            <div className="text-[11px] text-muted-foreground font-mono">
                              {item.employee_id || "—"} · {item.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant="outline" className="text-[10px] py-0 bg-muted/40 text-foreground">
                          {formatRoleLabel(item.role)}
                        </Badge>
                        <div className="text-[11px] text-muted-foreground mt-1">
                          {item.branch_name || "—"}
                          {item.joining_date ? ` · Joined ${formatDateStr(item.joining_date)}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                        {Number(item.retention_percentage ?? 0).toFixed(2)}%
                      </td>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                        <div className="font-semibold text-amber-700">
                          {formatINR(item.balance_retention_amount)}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          Ded: {formatINR(item.total_retention_deducted)} · Ref: {formatINR(item.total_retention_refunded)}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                        <div className="font-semibold text-emerald-700">
                          {formatINR(item.total_incentive_amount)}
                        </div>
                        <div className="text-[10px] text-muted-foreground flex flex-wrap gap-x-2">
                          <span>Pend: {formatINR(item.incentive_pending_approval)}</span>
                          <span>Appr: {formatINR(item.incentive_approved)}</span>
                          <span>Paid: {formatINR(item.incentive_paid)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <Badge variant="outline" className="text-xs bg-slate-50">
                          {item.incentive_entries_count ?? 0}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sm font-bold text-primary whitespace-nowrap">
                        {formatINR(item.combined_pending_total)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs gap-1 px-2.5 text-primary hover:text-primary/80 group-hover:bg-primary/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDetail(item);
                          }}
                        >
                          View Details <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </motion.tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold text-sm flex items-center justify-center shrink-0">
                {activeDetail?.name?.slice(0, 2).toUpperCase() || "—"}
              </div>
              <div className="min-w-0">
                <div className="text-lg font-bold text-foreground truncate">
                  {activeDetail?.name || "Employee Details"}
                </div>
                <div className="text-xs font-normal text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                  <span className="font-mono">{activeDetail?.employee_id || "—"}</span>
                  <span>·</span>
                  <span>{activeDetail?.email || "—"}</span>
                  <span>·</span>
                  <span>{formatRoleLabel(activeDetail?.role)}</span>
                  {activeDetail?.branch_name && (
                    <>
                      <span>·</span>
                      <span>{activeDetail.branch_name}</span>
                    </>
                  )}
                  {activeDetail?.joining_date && (
                    <>
                      <span>·</span>
                      <span>Joined {formatDateStr(activeDetail.joining_date)}</span>
                    </>
                  )}
                </div>
              </div>
            </DialogTitle>
            <DialogDescription className="sr-only">
              Monthly retention history and student-wise incentive breakdown for this employee.
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="text-sm">Loading retention & incentive breakdown...</span>
            </div>
          ) : (
            <div className="space-y-5 pt-2">
              {/* Summary Strip */}
              {activeDetail && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg border border-border bg-muted/20 p-3">
                    <div className="text-[11px] text-muted-foreground">Retention Balance</div>
                    <div className="text-base font-bold font-mono text-amber-700 mt-0.5">
                      {formatINR(activeDetail.balance_retention_amount)}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      Rate: {Number(activeDetail.retention_percentage ?? 0).toFixed(2)}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/20 p-3">
                    <div className="text-[11px] text-muted-foreground">Retention Ded. / Ref.</div>
                    <div className="text-sm font-bold font-mono text-foreground mt-0.5">
                      {formatINR(activeDetail.total_retention_deducted)}
                    </div>
                    <div className="text-[10px] text-emerald-700 mt-0.5">
                      Refunded: {formatINR(activeDetail.total_retention_refunded)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border bg-muted/20 p-3">
                    <div className="text-[11px] text-muted-foreground">Total Incentive</div>
                    <div className="text-base font-bold font-mono text-emerald-700 mt-0.5">
                      {formatINR(activeDetail.total_incentive_amount)}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      Unpaid: {formatINR(activeDetail.incentive_unpaid)} · Paid: {formatINR(activeDetail.incentive_paid)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                    <div className="text-[11px] text-primary font-medium">Combined Pending</div>
                    <div className="text-base font-bold font-mono text-primary mt-0.5">
                      {formatINR(activeDetail.combined_pending_total)}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      {activeDetail.incentive_entries_count ?? 0} incentive{" "}
                      {(activeDetail.incentive_entries_count ?? 0) === 1 ? "entry" : "entries"}
                    </div>
                  </div>
                </div>
              )}

              {/* Incentive Lifecycle Mini Bar */}
              {activeDetail && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2 flex items-center justify-between">
                    <span className="text-amber-800">Pending Approval</span>
                    <span className="font-mono font-semibold text-amber-900">
                      {formatINR(activeDetail.incentive_pending_approval)}
                    </span>
                  </div>
                  <div className="rounded-md border border-blue-200 bg-blue-50/70 px-3 py-2 flex items-center justify-between">
                    <span className="text-blue-800">Approved</span>
                    <span className="font-mono font-semibold text-blue-900">
                      {formatINR(activeDetail.incentive_approved)}
                    </span>
                  </div>
                  <div className="rounded-md border border-purple-200 bg-purple-50/70 px-3 py-2 flex items-center justify-between">
                    <span className="text-purple-800">Payable</span>
                    <span className="font-mono font-semibold text-purple-900">
                      {formatINR(activeDetail.incentive_payable)}
                    </span>
                  </div>
                  <div className="rounded-md border border-emerald-200 bg-emerald-50/70 px-3 py-2 flex items-center justify-between">
                    <span className="text-emerald-800">Paid</span>
                    <span className="font-mono font-semibold text-emerald-900">
                      {formatINR(activeDetail.incentive_paid)}
                    </span>
                  </div>
                </div>
              )}

              {/* Inner Tabs: Monthly Breakdown & Student Incentives */}
              <Tabs defaultValue="monthly" className="w-full space-y-3">
                <TabsList className="bg-muted/40 border border-border h-10 p-1">
                  <TabsTrigger
                    value="monthly"
                    className="text-xs px-4 data-[state=active]:bg-white data-[state=active]:text-primary"
                  >
                    Monthly Breakdown ({monthlyBreakdown.length})
                  </TabsTrigger>
                  <TabsTrigger
                    value="students"
                    className="text-xs px-4 data-[state=active]:bg-white data-[state=active]:text-primary"
                  >
                    Student Incentives ({studentBreakdown.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="monthly" className="outline-none space-y-2">
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-xs text-left min-w-[780px]">
                      <thead className="bg-muted/50 border-b border-border">
                        <tr>
                          <th className="px-3 py-2.5 font-medium text-muted-foreground whitespace-nowrap">Month</th>
                          <th className="px-3 py-2.5 font-medium text-muted-foreground whitespace-nowrap">Retention</th>
                          <th className="px-3 py-2.5 font-medium text-muted-foreground whitespace-nowrap">Refunded</th>
                          <th className="px-3 py-2.5 font-medium text-muted-foreground whitespace-nowrap">Salary Status</th>
                          <th className="px-3 py-2.5 font-medium text-muted-foreground whitespace-nowrap">Pending</th>
                          <th className="px-3 py-2.5 font-medium text-muted-foreground whitespace-nowrap">Approved</th>
                          <th className="px-3 py-2.5 font-medium text-muted-foreground whitespace-nowrap">Payable</th>
                          <th className="px-3 py-2.5 font-medium text-muted-foreground whitespace-nowrap">Paid</th>
                          <th className="px-3 py-2.5 font-medium text-muted-foreground whitespace-nowrap text-right">
                            Total Incentive
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/50">
                        {!monthlyBreakdown.length ? (
                          <tr>
                            <td colSpan={9} className="text-center py-10 text-muted-foreground text-sm">
                              No monthly breakdown data found.
                            </td>
                          </tr>
                        ) : (
                          monthlyBreakdown.map((m, idx) => {
                            const key = `${m.year}-${m.month}`;
                            const students = m.student_incentives || [];
                            const isExpanded = !collapsedMonths[key];
                            return (
                              <Fragment key={`u-month-${key}-${idx}`}>
                                <tr
                                  onClick={() => students.length > 0 && toggleMonth(key)}
                                  className={`transition-colors ${
                                    students.length > 0 ? "cursor-pointer hover:bg-muted/30" : "hover:bg-muted/20"
                                  }`}
                                >
                                  <td className="px-3 py-3 font-medium text-foreground whitespace-nowrap">
                                    <div className="flex items-center gap-1.5">
                                      {students.length > 0 ? (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            toggleMonth(key);
                                          }}
                                          className="p-0.5 rounded hover:bg-muted text-muted-foreground cursor-pointer"
                                        >
                                          {isExpanded ? (
                                            <ChevronDown className="w-3.5 h-3.5 text-foreground" />
                                          ) : (
                                            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                                          )}
                                        </button>
                                      ) : (
                                        <span className="w-4" />
                                      )}
                                      <CalendarDays className="w-3.5 h-3.5 text-muted-foreground/70 shrink-0" />
                                      <span className="font-semibold">
                                        {m.month_label || formatMonthYearLabel(m.month, m.year)}
                                      </span>
                                      {students.length > 0 && (
                                        <Badge variant="outline" className="text-[10px] py-0 px-1.5 h-4 bg-muted/60">
                                          {m.incentive_entries_count ?? students.length}
                                        </Badge>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-3 py-3 font-mono whitespace-nowrap text-amber-700 font-medium">
                                    {formatINR(m.retention_amount)}
                                  </td>
                                  <td className="px-3 py-3 font-mono whitespace-nowrap text-emerald-700">
                                    {formatINR(m.retention_refund_amount)}
                                  </td>
                                  <td className="px-3 py-3 whitespace-nowrap">
                                    <Badge
                                      variant="outline"
                                      className={
                                        m.is_disbursed
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] py-0"
                                          : "bg-amber-50 text-amber-700 border-amber-200 text-[10px] py-0"
                                      }
                                    >
                                      {m.is_disbursed ? "Disbursed" : "Not Disbursed"}
                                    </Badge>
                                  </td>
                                  <td className="px-3 py-3 font-mono whitespace-nowrap text-amber-700">
                                    {formatINR(m.incentive_pending_approval)}
                                  </td>
                                  <td className="px-3 py-3 font-mono whitespace-nowrap text-blue-700">
                                    {formatINR(m.incentive_approved)}
                                  </td>
                                  <td className="px-3 py-3 font-mono whitespace-nowrap text-purple-700">
                                    {formatINR(m.incentive_payable)}
                                  </td>
                                  <td className="px-3 py-3 font-mono whitespace-nowrap text-emerald-700">
                                    {formatINR(m.incentive_paid)}
                                  </td>
                                  <td className="px-3 py-3 font-mono font-bold text-foreground text-right whitespace-nowrap">
                                    {formatINR(m.incentive_amount)}
                                  </td>
                                </tr>

                                {isExpanded && students.length > 0 && (
                                  <tr className="bg-slate-50/70">
                                    <td colSpan={9} className="px-3 py-3 pl-6 sm:pl-9">
                                      <div className="border-l-2 border-primary/40 pl-3 space-y-2">
                                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 uppercase tracking-wide">
                                          <GraduationCap className="w-3.5 h-3.5 text-primary" />
                                          Student Incentives — {m.month_label || formatMonthYearLabel(m.month, m.year)}
                                        </div>
                                        <StudentIncentivesTable entries={students} />
                                      </div>
                                    </td>
                                  </tr>
                                )}
                              </Fragment>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </TabsContent>

                <TabsContent value="students" className="outline-none">
                  <StudentIncentivesTable
                    entries={studentBreakdown}
                    emptyMessage="No student-wise incentive breakdown available."
                  />
                </TabsContent>
              </Tabs>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
