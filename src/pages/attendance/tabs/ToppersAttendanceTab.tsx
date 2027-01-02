import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Award, CalendarDays, Eye, History, Layers, Search, Users, X } from "lucide-react";
import { topperService } from "@/service/topperService";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  clearPersistedFilters,
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { TableSkeleton } from "@/components/common/Skeletons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

type SubView = "students" | "batch-wise" | "register" | "history";

const DEFAULT_FILTERS = {
  subView: "students" as SubView,
  search: "",
  branch_id: "",
  batch_id: "",
  date: "",
  date_from: "",
  date_to: "",
  status: "",
};

const pctClass = (v: number) => {
  if (v >= 75) return "bg-green-100 text-green-700";
  if (v >= 50) return "bg-yellow-100 text-yellow-700";
  return "bg-red-100 text-red-700";
};

const STATUS_BADGE: Record<string, string> = {
  present: "bg-green-100 text-green-700",
  absent: "bg-red-100 text-red-700",
  late: "bg-yellow-100 text-yellow-700",
  half_day: "bg-blue-100 text-blue-700",
  on_leave: "bg-gray-100 text-gray-700",
};

const extractList = (res: any, extraKeys: string[] = []): any[] => {
  if (Array.isArray(res)) return res;
  const candidates = [res?.data, res?.results, res?.data?.results, res?.data?.data];
  for (const key of extraKeys) {
    candidates.push(res?.[key], res?.data?.[key], res?.data?.data?.[key]);
  }
  for (const c of candidates) {
    if (Array.isArray(c)) return c;
  }
  return [];
};

export default function ToppersAttendanceTab({ dropdowns }: { dropdowns?: any }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const branches = dropdowns?.branches || [];
  const batches = dropdowns?.batches || [];

  const storageKey = getFilterStorageKey("attendance_toppers", user?.id);
  const [filters, setFilters] = useState(() => loadPersistedFilters(storageKey, DEFAULT_FILTERS));
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    savePersistedFilters(storageKey, filters);
  }, [storageKey, filters]);

  const fetchData = async (active = filters) => {
    setLoading(true);
    try {
      if (active.subView === "students") {
        const res = await topperService.getTopperAttendanceStudents({
          search: active.search,
          branch_id: active.branch_id,
          batch_id: active.batch_id,
          date_from: active.date_from,
          date_to: active.date_to,
        });
        setRows(extractList(res, ["students"]));
      } else if (active.subView === "batch-wise") {
        const res = await topperService.getTopperAttendanceBatchWise({
          search: active.search,
          branch_id: active.branch_id,
          batch_id: active.batch_id,
          date_from: active.date_from,
          date_to: active.date_to,
        });
        setRows(extractList(res, ["batches", "batch_wise"]));
      } else if (active.subView === "register") {
        const res = await topperService.getTopperAttendanceRegister(active.batch_id || undefined, {
          branch_id: active.branch_id,
          batch_id: active.batch_id,
          date: active.date,
          date_from: active.date_from,
          date_to: active.date_to,
        });
        setRows(extractList(res, ["register", "students"]));
      } else {
        const res = await topperService.getTopperAttendanceHistory({
          search: active.search,
          branch_id: active.branch_id,
          batch_id: active.batch_id,
          date: active.date,
          date_from: active.date_from,
          date_to: active.date_to,
          status: active.status,
        });
        setRows(extractList(res, ["history", "records"]));
      }
    } catch (err: any) {
      setRows([]);
      toast.error(err?.response?.data?.message || "Failed to load topper attendance.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(filters);
  }, [filters.subView]);

  const filteredBatches = filters.branch_id
    ? batches.filter((b: any) => String(b.branch || b.branch_id || "") === String(filters.branch_id))
    : batches;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-border p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            <div>
              <h3 className="font-semibold text-sm text-foreground">Toppers Attendance</h3>
              <p className="text-xs text-muted-foreground">
                Super Admin view of attendance metrics, register, and logs for topper students.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-muted/30 p-0.5">
            {(
              [
                { id: "students", label: "Students", icon: Users },
                { id: "batch-wise", label: "Batch-Wise", icon: Layers },
                { id: "register", label: "Register", icon: CalendarDays },
                { id: "history", label: "History", icon: History },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                type="button"
                size="sm"
                variant={filters.subView === id ? "default" : "ghost"}
                className="h-8 text-xs gap-1.5"
                onClick={() => setFilters((f) => ({ ...f, subView: id }))}
              >
                <Icon className="w-3.5 h-3.5" /> {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 items-end">
          {filters.subView !== "register" && (
            <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
              <Label className="text-xs text-muted-foreground">Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search name, admission no..."
                  className="pl-9 h-9 text-sm"
                  value={filters.search}
                  onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                />
              </div>
            </div>
          )}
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
                {branches.map((b: any) => (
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
                {filteredBatches.map((b: any) => (
                  <SelectItem key={b.id} value={String(b.id)}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {(filters.subView === "register" || filters.subView === "history") && (
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">Date</Label>
              <Input
                type="date"
                className="h-9 text-sm w-40"
                value={filters.date}
                onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
              />
            </div>
          )}
          {filters.subView !== "register" && (
            <>
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">From Date</Label>
                <Input
                  type="date"
                  className="h-9 text-sm w-40"
                  value={filters.date_from}
                  onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">To Date</Label>
                <Input
                  type="date"
                  className="h-9 text-sm w-40"
                  value={filters.date_to}
                  onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))}
                />
              </div>
            </>
          )}
          {filters.subView === "history" && (
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">Status</Label>
              <Select
                value={filters.status || "all"}
                onValueChange={(v) => setFilters((f) => ({ ...f, status: v === "all" ? "" : v }))}
              >
                <SelectTrigger className="h-9 text-sm w-36">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="present">Present</SelectItem>
                  <SelectItem value="absent">Absent</SelectItem>
                  <SelectItem value="late">Late</SelectItem>
                  <SelectItem value="half_day">Half Day</SelectItem>
                  <SelectItem value="on_leave">On Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <Button onClick={() => fetchData(filters)} className="h-9 text-sm">
            Apply Filters
          </Button>
          <Button
            variant="outline"
            className="h-9 text-sm"
            onClick={() => {
              clearPersistedFilters(storageKey);
              const reset = { ...DEFAULT_FILTERS, subView: filters.subView };
              setFilters(reset);
              fetchData(reset);
            }}
          >
            <X className="w-3.5 h-3.5 mr-1" /> Clear
          </Button>
        </div>
      </div>

      {loading ? (
        <TableSkeleton columns={6} rows={6} className="mt-0" />
      ) : filters.subView === "students" ? (
        <div className="bg-white rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b border-border">
              <tr>
                {["Student", "Admission No.", "Branch / Batch", "Present", "Absent", "Late", "Attendance %", "Last Date", ""].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-12 text-muted-foreground text-sm">
                    No topper attendance records found.
                  </td>
                </tr>
              ) : (
                rows.map((s: any, i: number) => {
                  const profile = s.student_profile || s;
                  const name = profile.name || profile.full_name || "—";
                  const pct = Number(s.attendance_percentage ?? 0);
                  return (
                    <motion.tr
                      key={s.id || i}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.02, 0.2) }}
                      className="border-b border-border/50 hover:bg-muted/20 cursor-pointer transition-colors"
                      onClick={() => s.id && navigate(`/attendance/student/${s.id}`)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={profile.photo || profile.photo_url || undefined} />
                            <AvatarFallback className="text-xs bg-amber-100 text-amber-800">
                              {name.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium text-foreground">{name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {profile.admission_number || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{profile.branch_name || "—"}</div>
                        <div className="text-muted-foreground">{profile.batch_name || "—"}</div>
                      </td>
                      <td className="px-4 py-3 text-green-600 font-medium">{s.present_count ?? 0}</td>
                      <td className="px-4 py-3 text-red-600 font-medium">{s.absent_count ?? 0}</td>
                      <td className="px-4 py-3 text-yellow-600 font-medium">{s.late_count ?? 0}</td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs font-semibold ${pctClass(pct)}`}>
                          {pct.toFixed(1)}%
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {s.last_attendance_date || "—"}
                      </td>
                      <td className="px-4 py-3">
                        {s.id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/attendance/student/${s.id}`);
                            }}
                          >
                            <Eye className="w-4 h-4 text-muted-foreground" />
                          </Button>
                        )}
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : filters.subView === "batch-wise" ? (
        <div className="bg-white rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b border-border">
              <tr>
                {["Batch", "Branch", "Toppers", "Present", "Absent", "Late", "Attendance %"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-muted-foreground text-sm">
                    No batch-wise topper attendance found.
                  </td>
                </tr>
              ) : (
                rows.map((b: any, i: number) => {
                  const pct = Number(b.attendance_percentage ?? b.avg_attendance_percentage ?? 0);
                  return (
                    <tr key={b.batch_id || b.id || i} className="border-b border-border/50 hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{b.batch_name || b.name || "—"}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{b.branch_name || "—"}</td>
                      <td className="px-4 py-3">{b.topper_count ?? b.total_students ?? b.student_count ?? 0}</td>
                      <td className="px-4 py-3 text-green-600 font-medium">{b.present_count ?? 0}</td>
                      <td className="px-4 py-3 text-red-600 font-medium">{b.absent_count ?? 0}</td>
                      <td className="px-4 py-3 text-yellow-600 font-medium">{b.late_count ?? 0}</td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs font-semibold ${pctClass(pct)}`}>
                          {pct.toFixed(1)}%
                        </Badge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : filters.subView === "register" ? (
        <div className="bg-white rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b border-border">
              <tr>
                {["Student", "Admission No.", "Batch", "Status", "Present", "Absent", "Late", "Attendance %"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-muted-foreground text-sm">
                    No topper register entries found.
                  </td>
                </tr>
              ) : (
                rows.map((r: any, i: number) => {
                  const s = r.student || r;
                  const name = s.full_name || s.name || r.student_name || "—";
                  const status = r.today_status || r.status || "";
                  const pct = r.attendance_percentage != null ? Number(r.attendance_percentage) : null;
                  return (
                    <tr key={r.id || s.id || i} className="border-b border-border/50 hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {s.admission_number || r.admission_number || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs">{r.batch_name || s.batch_name || "—"}</td>
                      <td className="px-4 py-3">
                        {status ? (
                          <Badge className={`text-xs capitalize ${STATUS_BADGE[status] || "bg-gray-100 text-gray-700"}`}>
                            {String(status).replace(/_/g, " ")}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-green-600 font-medium">{r.present_count ?? "—"}</td>
                      <td className="px-4 py-3 text-red-600 font-medium">{r.absent_count ?? "—"}</td>
                      <td className="px-4 py-3 text-yellow-600 font-medium">{r.late_count ?? "—"}</td>
                      <td className="px-4 py-3">
                        {pct != null ? (
                          <Badge className={`text-xs font-semibold ${pctClass(pct)}`}>{pct.toFixed(1)}%</Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 border-b border-border">
              <tr>
                {["Date", "Student", "Admission No.", "Branch / Batch", "Status", "Notes"].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-muted-foreground text-sm">
                    No topper attendance history found.
                  </td>
                </tr>
              ) : (
                rows.map((r: any, i: number) => {
                  const status = String(r.status || "").toLowerCase();
                  return (
                    <tr key={r.id || i} className="border-b border-border/50 hover:bg-muted/20">
                      <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">
                        {r.date || r.attendance_date || "—"}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {r.student_name || r.user_name || r.student?.full_name || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {r.admission_number || r.student?.admission_number || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{r.branch_name || "—"}</div>
                        <div className="text-muted-foreground">{r.batch_name || "—"}</div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs capitalize ${STATUS_BADGE[status] || "bg-gray-100 text-gray-700"}`}>
                          {r.status_display || (status ? status.replace(/_/g, " ") : "—")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {r.notes || r.remarks || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
