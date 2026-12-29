import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Eye, X, QrCode, Camera } from "lucide-react";
import { attendanceActions } from "@/redux/actions";
import { API } from "@/service/api";
import { setFaculty, setFacultyLoading } from "@/redux/slices/attendanceSlice";
import type { RootState, AppDispatch } from "@/store";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/hooks/useAuth";
import { TableSkeleton } from "@/components/common/Skeletons";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import DataTable, { DataTableColumn } from "@/components/common/DataTable";
import {
  clearPersistedFilters,
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";

export default function FacultyTab({ dropdowns }: { dropdowns?: any }) {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const toast = useToast();
  const { faculty, facultyLoading, facultyCount = 0 } = useSelector((s: RootState) => s.attendance);
  const { user } = useAuth();

  const branches =
    dropdowns?.branches?.filter((b: any) => {
      if (user && user.role === "branch_manager" && user.branch) {
        return b.id === user.branch;
      }
      return true;
    }) || [];
  const facultyList =
    dropdowns?.faculty?.filter((f: any) => {
      if (user && user.role === "branch_manager" && user.branch) {
        return !f.branch_id || f.branch_id === user.branch;
      }
      return true;
    }) || [];

  const storageKey = getFilterStorageKey("attendance_faculty", user?.id);
  const pageStorageKey = `${storageKey}:page`;
  const defaultFilters = {
    search: "",
    branch_id: user && user.role === "branch_manager" && user.branch ? user.branch : "",
    from_date: "",
    to_date: "",
    status: "",
  };

  const [f, setF] = useState(() => loadPersistedFilters(storageKey, defaultFilters));

  const [currentPage, setCurrentPage] = useState<number>(() => {
    const saved = loadPersistedFilters(pageStorageKey, { page: 1 }).page;
    return Number.isFinite(Number(saved)) && Number(saved) >= 1 ? Number(saved) : 1;
  });
  const pageSize = 50;
  const totalPages = Math.max(1, Math.ceil(facultyCount / pageSize));

  useEffect(() => {
    savePersistedFilters(storageKey, f);
  }, [storageKey, f]);

  useEffect(() => {
    savePersistedFilters(pageStorageKey, { page: currentPage });
  }, [pageStorageKey, currentPage]);

  const fetchFaculty = (page = currentPage, activeFilters = f) => {
    const p = new URLSearchParams();
    Object.entries(activeFilters).forEach(([k, v]) => {
      if (v) p.set(k, v);
    });
    p.set("page", page.toString());
    dispatch({
      type: attendanceActions.GET_FACULTY,
      method: "GET",
      endPoint: `${API.ATTENDANCE.FACULTY}${p.toString() ? `?${p}` : ""}`,
      auth: true,
      setLoading: (v: boolean) => dispatch(setFacultyLoading(v)),
      getResponse: (res: any) => {
        if (res?.success)
          dispatch(setFaculty({ data: res.data, count: res.count ?? res.data.length }));
        else toast.error("Failed to load faculty.");
      },
      getError: (err: any) => toast.error(err?.response?.data?.message || "Error"),
    });
  };

  useEffect(() => {
    fetchFaculty(currentPage, f);
  }, []);

  const pct = (v: number) =>
    v >= 75
      ? "bg-green-100 text-green-700"
      : v >= 50
        ? "bg-yellow-100 text-yellow-700"
        : "bg-red-100 text-red-700";

  const formatTime = (timeStr?: string | null) => {
    if (!timeStr) return "—";
    try {
      const formatted = timeStr.includes(" ") ? timeStr.replace(" ", "T") : timeStr;
      const d = new Date(formatted);
      return isNaN(d.getTime()) ? timeStr : d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch {
      return timeStr;
    }
  };

  const renderMethodBadge = (display?: string | null, method?: string | null) => {
    const rawMethod = (method || "").toLowerCase();
    const rawDisplay = (display || "").toLowerCase();
    const isQr = rawMethod.includes("qr") || rawDisplay.includes("qr");
    const isSelfie = rawMethod.includes("selfie") || rawDisplay.includes("selfie");

    const label = display || (method ? (isQr ? "QR Scan" : isSelfie ? "Selfie" : method) : null);

    if (!label) return null;

    return (
      <Badge
        variant="outline"
        title={label}
        className={`text-[11px] font-normal whitespace-nowrap inline-flex items-center gap-1 px-1.5 py-0 h-5 ${
          isQr
            ? "border-blue-200 bg-blue-50/80 text-blue-700"
            : isSelfie
              ? "border-purple-200 bg-purple-50/80 text-purple-700"
              : "border-border bg-muted/40 text-muted-foreground"
        }`}
      >
        {isQr && <QrCode className="w-3 h-3 text-blue-600 shrink-0" />}
        {isSelfie && <Camera className="w-3 h-3 text-purple-600 shrink-0" />}
        <span className="truncate max-w-[140px]">{label}</span>
      </Badge>
    );
  };

  const columns: DataTableColumn<any>[] = [
    {
      key: "employee",
      header: "Employee",
      render: (fac: any) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-semibold">
            {(fac.user_name || "??").slice(0, 2).toUpperCase()}
          </div>
          <span className="font-medium text-foreground">
            {fac.user_name}
          </span>
        </div>
      ),
    },
    {
      key: "employee_id",
      header: "Employee ID",
      render: (fac: any) => (
        <span className="font-mono text-xs text-muted-foreground">
          {fac.employee_id || "—"}
        </span>
      ),
    },
    {
      key: "branch_name",
      header: "Branch",
      render: (fac: any) => <span className="text-xs">{fac.branch_name}</span>,
    },
    {
      key: "date",
      header: "Date",
      render: (fac: any) => <span className="text-xs">{fac.date}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (fac: any) => {
        const rawStatus = (fac.status || "").toLowerCase();
        const display = fac.status_display || fac.status;
        const isOffDay =
          rawStatus === "off_day" ||
          rawStatus === "weekly_off" ||
          rawStatus === "holiday" ||
          fac.is_off === true ||
          (display && (display.toLowerCase().includes("off") || display.toLowerCase().includes("holiday")));

        if (isOffDay) {
          return (
            <Badge className="text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              {display || "Weekly Off"}
            </Badge>
          );
        }

        return (
          <Badge
            className={`text-xs font-semibold ${
              rawStatus === "present"
                ? "bg-green-100 text-green-700"
                : rawStatus === "checkout_pending"
                  ? "bg-amber-100 text-amber-800"
                  : rawStatus === "late"
                    ? "bg-yellow-100 text-yellow-700"
                    : rawStatus === "half_day"
                      ? "bg-orange-100 text-orange-700"
                      : rawStatus === "absent"
                        ? "bg-red-100 text-red-700"
                        : "bg-muted text-muted-foreground"
            }`}
          >
            {display}
          </Badge>
        );
      },
    },
    {
      key: "checked_in_at",
      header: "Check In",
      render: (fac: any) => (
        <div className="flex flex-col gap-1 items-start">
          <span className="text-xs text-foreground font-medium font-mono">
            {formatTime(fac.checked_in_at)}
          </span>
          {renderMethodBadge(fac.check_in_method_display, fac.check_in_method)}
        </div>
      ),
    },
    {
      key: "checked_out_at",
      header: "Check Out",
      render: (fac: any) => (
        <div className="flex flex-col gap-1 items-start">
          <span className="text-xs text-foreground font-medium font-mono">
            {formatTime(fac.checked_out_at)}
          </span>
          {renderMethodBadge(fac.check_out_method_display, fac.check_out_method)}
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      className: "text-right",
      render: (fac: any) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 text-xs font-semibold hover:bg-muted"
          onClick={() => navigate(`/attendance/faculty/${fac.user_id || fac.user || fac.id}`)}
        >
          <Eye className="w-4 h-4 mr-1.5" /> View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-border p-4 flex flex-wrap gap-3 items-end">
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Search</Label>
          <Input
            placeholder="Search Employee"
            className="h-9 text-sm w-52 bg-muted/10"
            value={f.search}
            onChange={(e) => setF((p) => ({ ...p, search: e.target.value }))}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Branch</Label>
          <Select
            value={f.branch_id}
            onValueChange={(v) => setF((p) => ({ ...p, branch_id: v === "all" ? "" : v }))}
          >
            <SelectTrigger className="h-9 text-sm w-44 bg-muted/10">
              <SelectValue placeholder="Branch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map((b: any) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">Status</Label>
          <Select
            value={f.status}
            onValueChange={(v) => setF((p) => ({ ...p, status: v === "all" ? "" : v }))}
          >
            <SelectTrigger className="h-9 text-sm w-36 bg-muted/10">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="present">Present</SelectItem>
              <SelectItem value="checkout_pending">Checkout Pending</SelectItem>
              <SelectItem value="absent">Absent</SelectItem>
              <SelectItem value="late">Late</SelectItem>
              <SelectItem value="half_day">Half Day</SelectItem>
              <SelectItem value="leave">Leave</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">From Date</Label>
          <Input
            type="date"
            className="h-9 text-sm w-36"
            value={f.from_date}
            onChange={(e) => setF((p) => ({ ...p, from_date: e.target.value }))}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs text-muted-foreground">To Date</Label>
          <Input
            type="date"
            className="h-9 text-sm w-36"
            value={f.to_date}
            onChange={(e) => setF((p) => ({ ...p, to_date: e.target.value }))}
          />
        </div>
        <Button
          onClick={() => {
            setCurrentPage(1);
            fetchFaculty(1, f);
          }}
          className="h-9 bg-primary hover:bg-primary/90 text-primary-foreground text-sm"
        >
          Apply
        </Button>
        <Button
          variant="outline"
          className="h-9 text-sm"
          onClick={() => {
            clearPersistedFilters(storageKey);
            clearPersistedFilters(pageStorageKey);
            setF(defaultFilters);
            setCurrentPage(1);
            fetchFaculty(1, defaultFilters);
          }}
        >
          <X className="w-3 h-3 mr-1" />
          Clear
        </Button>
      </div>

      <DataTable
        columns={columns}
        data={faculty}
        searchable={false}
        exportable={false}
        loading={facultyLoading}
        emptyTitle="No employee attendance records found."
        serverPagination={true}
        currentPage={currentPage}
        totalCount={facultyCount}
        onPageChange={(page) => {
          setCurrentPage(page);
          fetchFaculty(page);
        }}
      />
    </div>
  );
}
