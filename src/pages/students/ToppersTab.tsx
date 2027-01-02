import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Award, Layers, List, Loader2, Search, StarOff, X } from "lucide-react";
import { topperService } from "@/service/topperService";
import { axiosRequest } from "@/service/axiosRequest";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  clearPersistedFilters,
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { TableSkeleton } from "@/components/common/Skeletons";
import DataTable, { type DataTableColumn } from "@/components/common/DataTable";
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
import { cn } from "@/lib/utils";

const BASE_URL = import.meta.env.VITE_APP_BASE_URL || "";

function getAuthHeaders(): Record<string, string> {
  try {
    const raw = localStorage.getItem("Insight_Login_Data");
    const token = raw ? JSON.parse(raw)?.access : "";
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

interface TopperStudentRow {
  id: string;
  admission_number: string;
  full_name: string;
  email?: string;
  phone_student?: string;
  course?: string;
  group_module?: string;
  batch_attempt?: string;
  branch_name?: string;
  batch_name?: string;
  enrolled_batches?: any[];
  status?: string;
  status_display?: string;
  is_topper?: boolean;
  photo_url?: string;
  enrolled_at?: string;
}

const DEFAULT_FILTERS = {
  view: "list",
  search: "",
  branch_id: "",
  batch_id: "",
  course: "",
  status: "",
  page: 1,
};

const formatBatchNames = (r: TopperStudentRow) => {
  if (Array.isArray(r.enrolled_batches) && r.enrolled_batches.length > 0) {
    return r.enrolled_batches
      .map((b: any) => (typeof b === "string" ? b : b?.name || b?.batch_name))
      .filter(Boolean)
      .join(", ");
  }
  return r.batch_name || r.batch_attempt || "—";
};

const statusPillClass = (status?: string) => {
  if (status === "active") return "bg-green-100 text-green-700";
  if (status === "inactive") return "bg-red-100 text-red-700";
  if (status === "alumni") return "bg-purple-100 text-purple-700";
  return "bg-gray-100 text-gray-700";
};

export default function ToppersTab() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const storageKey = getFilterStorageKey("students_toppers_tab", user?.id);

  const [filters, setFilters] = useState(() => loadPersistedFilters(storageKey, DEFAULT_FILTERS));
  const [dropdowns, setDropdowns] = useState<{ branches: any[]; batches: any[] }>({
    branches: [],
    batches: [],
  });
  const [students, setStudents] = useState<TopperStudentRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [batchGroups, setBatchGroups] = useState<any[]>([]);
  const [unassignedToppers, setUnassignedToppers] = useState<TopperStudentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const pageSize = 50;

  useEffect(() => {
    savePersistedFilters(storageKey, filters);
  }, [storageKey, filters]);

  useEffect(() => {
    axiosRequest({
      baseURL: BASE_URL,
      url: "/api/v1/batches/dropdowns/",
      method: "GET",
      headers: { ...getAuthHeaders() },
    })
      .then((res: any) => {
        const data = res?.data?.data || res?.data || {};
        setDropdowns({
          branches: Array.isArray(data.branches) ? data.branches : [],
          batches: Array.isArray(data.batches) ? data.batches : [],
        });
      })
      .catch(() => {});
  }, []);

  const fetchToppers = useCallback(async (active = filters) => {
    setLoading(true);
    try {
      const commonParams = {
        search: active.search,
        branch_id: active.branch_id,
        batch_id: active.batch_id,
        course: active.course,
        status: active.status,
      };

      if (active.view === "batch-wise") {
        const res = await topperService.getTopperStudentsBatchWise(commonParams);
        const raw = res?.data ?? res;
        const groups = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.batches)
            ? raw.batches
            : Array.isArray(raw?.results)
              ? raw.results
              : Array.isArray(res?.batches)
                ? res.batches
                : [];
        const unassigned = Array.isArray(raw?.unassigned_toppers)
          ? raw.unassigned_toppers
          : Array.isArray(res?.unassigned_toppers)
            ? res.unassigned_toppers
            : [];
        setBatchGroups(groups);
        setUnassignedToppers(unassigned);
      } else {
        const res = await topperService.getTopperStudents({
          ...commonParams,
          page: active.page,
          page_size: pageSize,
        });
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.results)
            ? res.results
            : [];
        setStudents(list);
        setTotalCount(res?.count ?? list.length);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to load topper students.");
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    fetchToppers(filters);
  }, [filters.view, filters.page]);

  const handleRemoveTopper = async (student: TopperStudentRow) => {
    setTogglingId(student.id);
    try {
      const res = await topperService.setStudentTopper(student.id, false);
      toast.success(res?.message || `${student.full_name} removed from toppers.`);
      fetchToppers(filters);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to update topper status.");
    } finally {
      setTogglingId(null);
    }
  };

  const columns: DataTableColumn<TopperStudentRow>[] = [
    {
      key: "name",
      header: "Student",
      exportValue: (r) => r.full_name,
      render: (r) => (
        <button
          onClick={() => navigate(`/students/${r.id}`)}
          className="flex items-center gap-2 hover:text-primary-dark text-left"
        >
          {r.photo_url ? (
            <img src={r.photo_url} alt={r.full_name} className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 grid place-items-center text-xs font-semibold">
              {(r.full_name || "ST")
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")}
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="font-medium">{r.full_name}</span>
            <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] px-1.5 py-0 gap-1">
              <Award className="w-3 h-3" /> Topper
            </Badge>
          </div>
        </button>
      ),
    },
    {
      key: "admissionNumber",
      header: "Admission No",
      exportValue: (r) => r.admission_number,
      className: "font-mono text-xs",
      render: (r) => r.admission_number || "—",
    },
    {
      key: "course",
      header: "Course",
      exportValue: (r) => String(r.course || ""),
      render: (r) => (
        <span className="capitalize">
          {typeof r.course === "string"
            ? r.course.replace(/_/g, " ")
            : (r.course as any)?.name?.replace(/_/g, " ") || "—"}
        </span>
      ),
    },
    {
      key: "batch",
      header: "Batch(es)",
      exportValue: (r) => formatBatchNames(r),
      render: (r) => <span className="text-xs">{formatBatchNames(r)}</span>,
    },
    {
      key: "branch",
      header: "Branch",
      exportValue: (r) => r.branch_name || "",
      render: (r) => <span className="text-xs">{r.branch_name || "—"}</span>,
    },
    {
      key: "contact",
      header: "Contact",
      exportValue: (r) => `${r.phone_student || ""} ${r.email || ""}`,
      render: (r) => (
        <div className="text-xs">
          <div>{r.phone_student || "—"}</div>
          <div className="text-muted-foreground">{r.email || ""}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      exportValue: (r) => r.status_display || r.status || "",
      render: (r) => (
        <span
          className={cn(
            "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
            statusPillClass(r.status)
          )}
        >
          {r.status_display || r.status || "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      render: (r) => (
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
          disabled={togglingId === r.id}
          onClick={(e) => {
            e.stopPropagation();
            handleRemoveTopper(r);
          }}
        >
          {togglingId === r.id ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <>
              <StarOff className="w-3.5 h-3.5 mr-1" />
              Remove
            </>
          )}
        </Button>
      ),
    },
  ];

  const renderStudentCardRow = (s: TopperStudentRow) => (
    <tr
      key={s.id}
      onClick={() => navigate(`/students/${s.id}`)}
      className="border-b border-border/50 last:border-0 hover:bg-muted/20 cursor-pointer transition-colors"
    >
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">{s.full_name}</span>
          <Badge className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] px-1.5 py-0">
            Topper
          </Badge>
        </div>
      </td>
      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{s.admission_number || "—"}</td>
      <td className="px-4 py-3 text-xs capitalize">
        {typeof s.course === "string" ? s.course.replace(/_/g, " ") : "—"}
      </td>
      <td className="px-4 py-3 text-xs">{s.branch_name || "—"}</td>
      <td className="px-4 py-3 text-xs">{s.phone_student || s.email || "—"}</td>
      <td className="px-4 py-3 text-right">
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
          disabled={togglingId === s.id}
          onClick={(e) => {
            e.stopPropagation();
            handleRemoveTopper(s);
          }}
        >
          {togglingId === s.id ? <Loader2 className="w-3 h-3 animate-spin" /> : "Remove Topper"}
        </Button>
      </td>
    </tr>
  );

  return (
    <div className="space-y-4">
      {/* Header / View Toggle */}
      <div className="bg-white rounded-xl border border-border p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="font-semibold text-sm text-foreground">Topper Students</h3>
              <p className="text-xs text-muted-foreground">
                Super Admin view of students tagged as toppers.
              </p>
            </div>
          </div>
          <div className="inline-flex rounded-lg border border-border bg-muted/30 p-0.5">
            <Button
              type="button"
              size="sm"
              variant={filters.view === "list" ? "default" : "ghost"}
              className="h-8 text-xs gap-1.5"
              onClick={() => setFilters((f) => ({ ...f, view: "list", page: 1 }))}
            >
              <List className="w-3.5 h-3.5" /> All Toppers
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filters.view === "batch-wise" ? "default" : "ghost"}
              className="h-8 text-xs gap-1.5"
              onClick={() => setFilters((f) => ({ ...f, view: "batch-wise", page: 1 }))}
            >
              <Layers className="w-3.5 h-3.5" /> Batch-Wise
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
            <Label className="text-xs text-muted-foreground">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Name, admission no, email, phone..."
                className="pl-9 h-9 text-sm"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    const next = { ...filters, page: 1 };
                    setFilters(next);
                    fetchToppers(next);
                  }
                }}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs text-muted-foreground">Branch</Label>
            <Select
              value={filters.branch_id || "all"}
              onValueChange={(v) => setFilters((f) => ({ ...f, branch_id: v === "all" ? "" : v }))}
            >
              <SelectTrigger className="h-9 text-sm w-44">
                <SelectValue placeholder="All Branches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Branches</SelectItem>
                {dropdowns.branches.map((b: any) => (
                  <SelectItem key={b.id} value={String(b.id)}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs text-muted-foreground">Batch</Label>
            <Select
              value={filters.batch_id || "all"}
              onValueChange={(v) => setFilters((f) => ({ ...f, batch_id: v === "all" ? "" : v }))}
            >
              <SelectTrigger className="h-9 text-sm w-44">
                <SelectValue placeholder="All Batches" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Batches</SelectItem>
                {dropdowns.batches.map((b: any) => (
                  <SelectItem key={b.id} value={String(b.id)}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs text-muted-foreground">Course</Label>
            <Select
              value={filters.course || "all"}
              onValueChange={(v) => setFilters((f) => ({ ...f, course: v === "all" ? "" : v }))}
            >
              <SelectTrigger className="h-9 text-sm w-40">
                <SelectValue placeholder="All Courses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Courses</SelectItem>
                <SelectItem value="cseet">CSEET</SelectItem>
                <SelectItem value="cs_executive">CS Executive</SelectItem>
                <SelectItem value="cs_professional">CS Professional</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1">
            <Label className="text-xs text-muted-foreground">Status</Label>
            <Select
              value={filters.status || "all"}
              onValueChange={(v) => setFilters((f) => ({ ...f, status: v === "all" ? "" : v }))}
            >
              <SelectTrigger className="h-9 text-sm w-36">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="transferred">Transferred</SelectItem>
                <SelectItem value="alumni">Alumni</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            className="h-9 text-sm"
            onClick={() => {
              const next = { ...filters, page: 1 };
              setFilters(next);
              fetchToppers(next);
            }}
          >
            Apply Filters
          </Button>
          <Button
            variant="outline"
            className="h-9 text-sm"
            onClick={() => {
              clearPersistedFilters(storageKey);
              const reset = { ...DEFAULT_FILTERS, view: filters.view };
              setFilters(reset);
              fetchToppers(reset);
            }}
          >
            <X className="w-3.5 h-3.5 mr-1" /> Clear
          </Button>
        </div>
      </div>

      {filters.view === "list" ? (
        loading && students.length === 0 ? (
          <TableSkeleton columns={7} rows={6} className="mt-0" />
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-end">
              <Badge variant="outline" className="px-3 py-1.5 text-xs font-medium bg-muted/40 border-border">
                Total Toppers: <span className="font-bold ml-1.5 text-foreground">{totalCount}</span>
              </Badge>
            </div>
            <DataTable
              columns={columns}
              data={students}
              exportable={true}
              onRowClick={(r) => navigate(`/students/${r.id}`)}
              serverPagination={true}
              currentPage={filters.page}
              totalCount={totalCount}
              pageSize={pageSize}
              onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))}
              loading={loading}
            />
          </div>
        )
      ) : loading ? (
        <TableSkeleton columns={6} rows={5} className="mt-0" />
      ) : batchGroups.length === 0 && unassignedToppers.length === 0 ? (
        <div className="bg-white rounded-xl border border-border py-12 text-center text-muted-foreground text-sm">
          No topper students found.
        </div>
      ) : (
        <div className="space-y-4">
          {batchGroups.map((group: any, idx: number) => {
            const list: TopperStudentRow[] = Array.isArray(group.toppers)
              ? group.toppers
              : Array.isArray(group.students)
                ? group.students
                : [];
            const title = group.batch_name || group.name || `Batch ${idx + 1}`;
            return (
              <div key={group.batch_id || group.id || idx} className="bg-white rounded-xl border border-border overflow-hidden">
                <div className="px-4 py-3 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-primary" />
                    <span className="font-semibold text-sm text-foreground">{title}</span>
                    {group.branch_name && (
                      <span className="text-xs text-muted-foreground">• {group.branch_name}</span>
                    )}
                  </div>
                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 text-xs">
                    {group.topper_count ?? group.count ?? list.length} Topper
                    {(group.topper_count ?? group.count ?? list.length) === 1 ? "" : "s"}
                  </Badge>
                </div>
                {list.length === 0 ? (
                  <p className="px-4 py-6 text-xs text-muted-foreground text-center">No toppers in this batch.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/20 border-b border-border/60 text-xs text-muted-foreground">
                        <tr>
                          <th className="px-4 py-2.5 text-left font-medium">Student</th>
                          <th className="px-4 py-2.5 text-left font-medium">Admission No</th>
                          <th className="px-4 py-2.5 text-left font-medium">Course</th>
                          <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                          <th className="px-4 py-2.5 text-left font-medium">Contact</th>
                          <th className="px-4 py-2.5 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody>{list.map(renderStudentCardRow)}</tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}

          {unassignedToppers.length > 0 && (
            <div className="bg-white rounded-xl border border-amber-200 overflow-hidden">
              <div className="px-4 py-3 bg-amber-50/70 border-b border-amber-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600" />
                  <span className="font-semibold text-sm text-amber-900">Unassigned Toppers</span>
                </div>
                <Badge className="bg-amber-100 text-amber-800 border border-amber-300 text-xs">
                  {unassignedToppers.length}
                </Badge>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/20 border-b border-border/60 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5 text-left font-medium">Student</th>
                      <th className="px-4 py-2.5 text-left font-medium">Admission No</th>
                      <th className="px-4 py-2.5 text-left font-medium">Course</th>
                      <th className="px-4 py-2.5 text-left font-medium">Branch</th>
                      <th className="px-4 py-2.5 text-left font-medium">Contact</th>
                      <th className="px-4 py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>{unassignedToppers.map(renderStudentCardRow)}</tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
