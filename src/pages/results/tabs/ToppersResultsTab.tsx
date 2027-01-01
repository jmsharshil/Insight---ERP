import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Award,
  BarChart2,
  BookOpen,
  CheckCircle,
  Layers,
  Search,
  Trophy,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { topperService } from "@/service/topperService";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SubView = "summary" | "subject-wise" | "batch-wise" | "students";

const DEFAULT_STATE = {
  subView: "summary" as SubView,
  search: "",
  page: 1,
};

const extractList = (res: any): any[] => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data?.results)) return res.data.results;
  if (Array.isArray(res?.data?.data)) return res.data.data;
  return [];
};

const fmtNum = (val: any, digits = 1) =>
  val != null && !Number.isNaN(Number(val)) ? Number(val).toFixed(digits) : "—";

const passBadgeClass = (pct: number) => {
  if (pct >= 75) return "bg-green-50 text-green-700 border-green-200";
  if (pct >= 50) return "bg-yellow-50 text-yellow-700 border-yellow-200";
  return "bg-red-50 text-red-700 border-red-200";
};

export default function ToppersResultsTab() {
  const { user } = useAuth();
  const toast = useToast();
  const storageKey = getFilterStorageKey("results_toppers", user?.id);

  const [state, setState] = useState(() => loadPersistedFilters(storageKey, DEFAULT_STATE));
  const [summary, setSummary] = useState<any>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const pageSize = 50;

  useEffect(() => {
    savePersistedFilters(storageKey, state);
  }, [storageKey, state]);

  const fetchData = async (active = state) => {
    setLoading(true);
    try {
      if (active.subView === "summary") {
        const res = await topperService.getTopperResultsSummary();
        setSummary(res?.data || res || null);
      } else if (active.subView === "subject-wise") {
        const res = await topperService.getTopperResultsSubjectWise();
        setRows(extractList(res));
      } else if (active.subView === "batch-wise") {
        const res = await topperService.getTopperResultsBatchWise();
        setRows(extractList(res));
      } else {
        const res = await topperService.getTopperResultsStudents({
          search: active.search,
          page: active.page,
          page_size: pageSize,
        });
        const list = extractList(res);
        setRows(list);
        setTotalCount(res?.count ?? list.length);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to load topper results.");
      setRows([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(state);
  }, [state.subView, state.page]);

  const renderAnalyticsTable = (labelHeader: string, getName: (row: any) => string) => (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-xl border border-border shadow-sm overflow-hidden"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
            <tr className="border-b border-border/80">
              <th rowSpan={2} className="px-4 py-3 font-semibold text-left align-middle border-r border-border min-w-[200px]">
                {labelHeader}
              </th>
              <th colSpan={4} className="px-3 py-2 font-semibold text-center border-r border-border bg-muted/40 text-[11px] tracking-wider">
                Students & Pass Rate
              </th>
              <th colSpan={3} className="px-3 py-2 font-semibold text-center border-r border-border bg-muted/40 text-[11px] tracking-wider">
                Marks
              </th>
              <th colSpan={7} className="px-3 py-2 font-semibold text-center bg-primary/10 text-primary text-[11px] tracking-wider">
                Percentage Comparison
              </th>
            </tr>
            <tr className="border-b border-border text-[11px]">
              <th className="px-3 py-2 font-medium text-center">Total</th>
              <th className="px-3 py-2 font-medium text-center">Appeared</th>
              <th className="px-3 py-2 font-medium text-center">Passed</th>
              <th className="px-3 py-2 font-medium text-center border-r border-border">Pass %</th>
              <th className="px-3 py-2 font-medium text-center">Avg</th>
              <th className="px-3 py-2 font-medium text-center">Highest</th>
              <th className="px-3 py-2 font-medium text-center border-r border-border">Lowest</th>
              <th className="px-3 py-2 font-medium text-center bg-primary/5">Present %</th>
              <th className="px-3 py-2 font-medium text-center bg-primary/5">≥40% Pass</th>
              <th className="px-3 py-2 font-medium text-center bg-primary/5">≥50% Agg</th>
              <th className="px-3 py-2 font-medium text-center bg-primary/5">≥60% Exempt</th>
              <th className="px-3 py-2 font-medium text-center bg-primary/5">Avg %</th>
              <th className="px-3 py-2 font-medium text-center bg-primary/5">High %</th>
              <th className="px-3 py-2 font-medium text-center bg-primary/5">Low %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={15} className="py-12 text-center text-muted-foreground text-sm">
                  No topper {labelHeader.toLowerCase()} results available.
                </td>
              </tr>
            ) : (
              rows.map((row: any, i: number) => {
                const pc = row.percentage_comparison;
                const passPct = Number(row.pass_percentage ?? 0);
                return (
                  <tr key={i} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-medium text-foreground border-r border-border/50">
                      {getName(row)}
                    </td>
                    <td className="px-3 py-3 text-center">{row.total_students ?? 0}</td>
                    <td className="px-3 py-3 text-center text-muted-foreground">
                      {row.appeared_students ?? row.total_students ?? 0}
                    </td>
                    <td className="px-3 py-3 text-center">{row.passed_students ?? 0}</td>
                    <td className="px-3 py-3 text-center border-r border-border/50">
                      <Badge variant="outline" className={passBadgeClass(passPct)}>
                        {fmtNum(passPct)}%
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-center font-medium">{fmtNum(row.average_marks)}</td>
                    <td className="px-3 py-3 text-center text-green-600 font-medium">{row.highest_marks ?? 0}</td>
                    <td className="px-3 py-3 text-center text-red-600 font-medium border-r border-border/50">
                      {row.lowest_marks ?? 0}
                    </td>
                    <td className="px-3 py-3 text-center bg-primary/[0.02]">
                      {pc?.present_percentage != null ? `${fmtNum(pc.present_percentage)}%` : "—"}
                    </td>
                    <td className="px-3 py-3 text-center bg-primary/[0.02]">
                      {pc?.pass_40_plus_percentage != null ? (
                        <Badge variant="outline" className="text-xs bg-emerald-50 text-emerald-700 border-emerald-200">
                          {fmtNum(pc.pass_40_plus_percentage)}%
                        </Badge>
                      ) : "—"}
                    </td>
                    <td className="px-3 py-3 text-center bg-primary/[0.02]">
                      {pc?.aggregate_50_plus_percentage != null ? (
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                          {fmtNum(pc.aggregate_50_plus_percentage)}%
                        </Badge>
                      ) : "—"}
                    </td>
                    <td className="px-3 py-3 text-center bg-primary/[0.02]">
                      {pc?.exempt_60_plus_percentage != null ? (
                        <Badge variant="outline" className="text-xs bg-purple-50 text-purple-700 border-purple-200">
                          {fmtNum(pc.exempt_60_plus_percentage)}%
                        </Badge>
                      ) : "—"}
                    </td>
                    <td className="px-3 py-3 text-center font-medium bg-primary/[0.02]">
                      {pc?.average_marks_percentage != null ? `${fmtNum(pc.average_marks_percentage)}%` : "—"}
                    </td>
                    <td className="px-3 py-3 text-center text-green-600 font-medium bg-primary/[0.02]">
                      {pc?.highest_marks_percentage != null ? `${fmtNum(pc.highest_marks_percentage)}%` : "—"}
                    </td>
                    <td className="px-3 py-3 text-center text-red-600 font-medium bg-primary/[0.02]">
                      {pc?.lowest_marks_percentage != null ? `${fmtNum(pc.lowest_marks_percentage)}%` : "—"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </motion.div>
  );

  const overall = summary?.overall || summary || {};
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="space-y-5">
      {/* Sub-navigation bar */}
      <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-600" />
          <div>
            <h3 className="font-semibold text-sm text-foreground">Toppers Results Analytics</h3>
            <p className="text-xs text-muted-foreground">
              Super Admin view of published exam performance for tagged topper students.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-muted/30 p-0.5">
          {(
            [
              { id: "summary", label: "Summary", icon: Trophy },
              { id: "subject-wise", label: "Subject-Wise", icon: BookOpen },
              { id: "batch-wise", label: "Batch-Wise", icon: Layers },
              { id: "students", label: "Student Results", icon: Users },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              type="button"
              size="sm"
              variant={state.subView === id ? "default" : "ghost"}
              className="h-8 text-xs gap-1.5"
              onClick={() => setState((s) => ({ ...s, subView: id, page: 1 }))}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </Button>
          ))}
        </div>
      </div>

      {state.subView === "students" && (
        <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search student, admission no, exam, subject..."
              className="pl-9 h-9 text-sm"
              value={state.search}
              onChange={(e) => setState((s) => ({ ...s, search: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const next = { ...state, page: 1 };
                  setState(next);
                  fetchData(next);
                }
              }}
            />
          </div>
          <Button
            className="h-9 text-sm"
            onClick={() => {
              const next = { ...state, page: 1 };
              setState(next);
              fetchData(next);
            }}
          >
            Search
          </Button>
          {state.search && (
            <Button
              variant="outline"
              className="h-9 text-sm"
              onClick={() => {
                const next = { ...state, search: "", page: 1 };
                setState(next);
                fetchData(next);
              }}
            >
              <X className="w-3.5 h-3.5 mr-1" /> Clear
            </Button>
          )}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : state.subView === "summary" ? (
        !summary ? (
          <div className="text-center py-12 bg-white rounded-xl border border-border text-sm text-muted-foreground">
            No topper results summary available.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-border flex items-center gap-4 shadow-sm">
                <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                    Toppers Evaluated
                  </p>
                  <h4 className="text-2xl font-bold font-heading">{overall.total_students ?? 0}</h4>
                </div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-border flex items-center gap-4 shadow-sm">
                <div className="p-3 bg-green-100 rounded-xl text-green-600">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                    Passed Toppers
                  </p>
                  <h4 className="text-2xl font-bold font-heading">{overall.passed_students ?? 0}</h4>
                </div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-border flex items-center gap-4 shadow-sm">
                <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                    Pass Percentage
                  </p>
                  <h4 className="text-2xl font-bold font-heading">
                    {overall.pass_percentage != null ? `${Number(overall.pass_percentage).toFixed(2)}%` : "0%"}
                  </h4>
                </div>
              </div>
              <div className="bg-white p-5 rounded-xl border border-border flex items-center gap-4 shadow-sm">
                <div className="p-3 bg-orange-100 rounded-xl text-orange-600">
                  <BarChart2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                    Avg Marks
                  </p>
                  <h4 className="text-2xl font-bold font-heading">
                    {overall.average_marks != null ? Number(overall.average_marks).toFixed(2) : "0"}
                  </h4>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-5 rounded-xl border border-border shadow-sm">
                <h3 className="font-heading font-semibold mb-4 text-sm">Top Subjects (Toppers Pass %)</h3>
                {Array.isArray(summary.top_subjects) && summary.top_subjects.length > 0 ? (
                  <div className="w-full" style={{ height: 320 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={summary.top_subjects.map((s: any) => {
                          const name = s.exam__subject__name || s.subject_name || "Unknown";
                          return {
                            name: name.length > 14 ? `${name.slice(0, 14)}...` : name,
                            fullName: name,
                            passPct: s.pass_pct != null ? Number(Number(s.pass_pct).toFixed(2)) : 0,
                            avgMarks: s.avg_marks != null ? Number(Number(s.avg_marks).toFixed(2)) : 0,
                          };
                        })}
                        margin={{ top: 10, right: 10, left: 0, bottom: 55 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6b7280" }} angle={-40} textAnchor="end" interval={0} height={65} />
                        <YAxis tick={{ fontSize: 12, fill: "#6b7280" }} />
                        <Tooltip labelFormatter={(l, p) => p?.[0]?.payload?.fullName || l} />
                        <Legend />
                        <Bar dataKey="passPct" name="Pass %" fill="#22c55e" radius={[4, 4, 0, 0]} maxBarSize={40} />
                        <Bar dataKey="avgMarks" name="Avg Marks" fill="#f97316" radius={[4, 4, 0, 0]} maxBarSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center border-2 border-dashed border-border rounded-lg text-sm text-muted-foreground">
                    No subject data available.
                  </div>
                )}
              </div>

              <div className="bg-white p-5 rounded-xl border border-border shadow-sm">
                <h3 className="font-heading font-semibold mb-4 text-sm">Top Batches (Toppers Pass %)</h3>
                {Array.isArray(summary.top_batches) && summary.top_batches.length > 0 ? (
                  <div className="w-full" style={{ height: 320 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={summary.top_batches.map((b: any) => {
                          const name = b.exam__batch__name || b.batch_name || "Unknown";
                          return {
                            name: name.length > 14 ? `${name.slice(0, 14)}...` : name,
                            fullName: name,
                            passPct: b.pass_pct != null ? Number(Number(b.pass_pct).toFixed(2)) : 0,
                          };
                        })}
                        margin={{ top: 10, right: 10, left: 0, bottom: 55 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6b7280" }} angle={-40} textAnchor="end" interval={0} height={65} />
                        <YAxis tick={{ fontSize: 12, fill: "#6b7280" }} />
                        <Tooltip labelFormatter={(l, p) => p?.[0]?.payload?.fullName || l} />
                        <Legend />
                        <Bar dataKey="passPct" name="Pass %" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center border-2 border-dashed border-border rounded-lg text-sm text-muted-foreground">
                    No batch data available.
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      ) : state.subView === "subject-wise" ? (
        renderAnalyticsTable("Subject", (r) => r.subject_name || "—")
      ) : state.subView === "batch-wise" ? (
        renderAnalyticsTable("Batch", (r) => r.batch_name || r.name || "—")
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-end">
            <Badge variant="outline" className="px-3 py-1.5 text-xs font-medium bg-muted/40 border-border">
              Total Results: <span className="font-bold ml-1.5 text-foreground">{totalCount}</span>
            </Badge>
          </div>
          <div className="bg-white rounded-xl border border-border overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 border-b border-border text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Student</th>
                  <th className="px-4 py-3 text-left font-medium">Admission No</th>
                  <th className="px-4 py-3 text-left font-medium">Exam</th>
                  <th className="px-4 py-3 text-left font-medium">Subject</th>
                  <th className="px-4 py-3 text-left font-medium">Batch</th>
                  <th className="px-4 py-3 text-center font-medium">Marks</th>
                  <th className="px-4 py-3 text-center font-medium">%</th>
                  <th className="px-4 py-3 text-center font-medium">Result</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-muted-foreground text-sm">
                      No topper exam results found.
                    </td>
                  </tr>
                ) : (
                  rows.map((r: any, i: number) => {
                    const isPass =
                      r.is_pass === true ||
                      r.is_pass === "true" ||
                      String(r.status || "").toLowerCase() === "pass";
                    const pct = r.percentage != null ? Number(r.percentage) : null;
                    return (
                      <tr key={r.id || i} className="border-b border-border/50 hover:bg-muted/20">
                        <td className="px-4 py-3 font-medium">
                          {r.student_name || r.student?.full_name || "—"}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {r.admission_number || r.student?.admission_number || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {r.exam_title || r.exam_name || r.exam?.title || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {r.subject_name || r.exam?.subject_name || "—"}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {r.batch_name || r.exam?.batch_name || "—"}
                        </td>
                        <td className="px-4 py-3 text-center font-medium">
                          {r.marks_obtained ?? "—"}
                          {r.total_marks != null ? ` / ${r.total_marks}` : ""}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {pct != null ? `${pct.toFixed(1)}%` : "—"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Badge
                            variant="outline"
                            className={
                              isPass
                                ? "bg-green-50 text-green-700 border-green-200 text-xs"
                                : "bg-red-50 text-red-700 border-red-200 text-xs"
                            }
                          >
                            {r.status_display || (isPass ? "Pass" : "Fail")}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
              <span>
                Page {state.page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={state.page <= 1}
                  onClick={() => setState((s) => ({ ...s, page: s.page - 1 }))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={state.page >= totalPages}
                  onClick={() => setState((s) => ({ ...s, page: s.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
