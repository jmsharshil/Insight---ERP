import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import PageHeader from "@/components/layout/PageHeader";
import StatCard from "@/components/common/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useDropdown } from "@/hooks/useDropdown";
import { useToast } from "@/hooks/useToast";
import { useUI } from "@/hooks/useUI";
import { API } from "@/service/api";
import { axiosRequest } from "@/service/axiosRequest";
import { salesCalendarService } from "@/service/salesCalendarService";
import type {
  SalesCalendarDateResponse,
  SalesCalendarDayEvent,
  SalesCalendarMonthResponse,
  SalesPlanInventoryStatusResponse,
} from "@/types/salesCalendar";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { SalesCalendarDayPanel } from "./components/SalesCalendarDayPanel";
import { SalesCalendarEventModal } from "./components/SalesCalendarEventModal";
import {
  formatCalendarTime,
  getEventChipAccent,
  getInventoryStatusBadge,
  getMonthGridDays,
  getTodayStr,
  toDateStr,
} from "./components/salesCalendarUtils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const EVENT_TYPE_OPTIONS = [
  { value: "all", label: "All Types" },
  { value: "seminar", label: "Seminar" },
  { value: "fair", label: "Education Fair" },
  { value: "exhibition", label: "Exhibition" },
  { value: "school", label: "School Visit" },
  { value: "workshop", label: "Workshop" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "scheduled", label: "Scheduled" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "pending", label: "Pending" },
  { value: "cancelled", label: "Cancelled" },
];

export default function SalesCalendarPage() {
  const { user } = useAuth();
  const { setPageTitle } = useUI();
  const toast = useToast();

  useEffect(() => {
    setPageTitle("Sales Events Calendar");
  }, [setPageTitle]);

  const todayStr = useMemo(() => getTodayStr(), []);
  const now = useMemo(() => new Date(), []);
  const storageKey = getFilterStorageKey("sales_calendar", user?.id);

  const persisted = useMemo(
    () =>
      loadPersistedFilters(storageKey, {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        selectedDate: todayStr,
        typeFilter: "all",
        statusFilter: "all",
        userIdFilter: "all",
        branchIdFilter: "all",
        search: "",
      }),
    [storageKey, now, todayStr]
  );

  const [year, setYear] = useState<number>(Number(persisted.year) || now.getFullYear());
  const [month, setMonth] = useState<number>(Number(persisted.month) || now.getMonth() + 1);
  const [selectedDate, setSelectedDate] = useState<string>(persisted.selectedDate || todayStr);
  const [typeFilter, setTypeFilter] = useState<string>(persisted.typeFilter || "all");
  const [statusFilter, setStatusFilter] = useState<string>(persisted.statusFilter || "all");
  const [userIdFilter, setUserIdFilter] = useState<string>(persisted.userIdFilter || "all");
  const [branchIdFilter, setBranchIdFilter] = useState<string>(persisted.branchIdFilter || "all");
  const [search, setSearch] = useState<string>(persisted.search || "");
  const [debouncedSearch, setDebouncedSearch] = useState<string>(persisted.search || "");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    savePersistedFilters(storageKey, {
      year,
      month,
      selectedDate,
      typeFilter,
      statusFilter,
      userIdFilter,
      branchIdFilter,
      search,
    });
  }, [
    storageKey,
    year,
    month,
    selectedDate,
    typeFilter,
    statusFilter,
    userIdFilter,
    branchIdFilter,
    search,
  ]);

  const { options: branches, fetchOptions: fetchBranches } = useDropdown("branches", false);
  const [staffUsers, setStaffUsers] = useState<Array<{ id: string; name: string; role_display?: string }>>([]);

  useEffect(() => {
    fetchBranches();
    const loadUsers = async () => {
      try {
        const raw = localStorage.getItem("Insight_Login_Data");
        const token = raw ? JSON.parse(raw)?.access : "";
        const res = await axiosRequest({
          baseURL: import.meta.env.VITE_APP_BASE_URL || "",
          url: API.USERS.LIST,
          method: "GET",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const list = res?.data?.results || res?.data?.data || res?.data || [];
        if (Array.isArray(list)) {
          setStaffUsers(
            list
              .filter((u: any) => !["student", "parents", "parent"].includes(String(u.role || "").toLowerCase()))
              .map((u: any) => ({
                id: String(u.id),
                name: u.name || u.full_name || u.email || "Staff",
                role_display: u.role_display || u.role,
              }))
          );
        }
      } catch {
        // Non-admin / restricted viewers may not have permission for users list; degrade silently
      }
    };
    loadUsers();
  }, [fetchBranches]);

  const [monthData, setMonthData] = useState<SalesCalendarMonthResponse | null>(null);
  const [monthLoading, setMonthLoading] = useState<boolean>(true);
  const [monthError, setMonthError] = useState<string | null>(null);
  const [forbiddenError, setForbiddenError] = useState<string | null>(null);

  const [dayData, setDayData] = useState<SalesCalendarDateResponse | null>(null);
  const [dayLoading, setDayLoading] = useState<boolean>(true);
  const [dayError, setDayError] = useState<string | null>(null);

  const [activeEventModal, setActiveEventModal] = useState<SalesCalendarDayEvent | null>(null);

  const sharedFilterParams = useMemo(
    () => ({
      type: typeFilter !== "all" ? typeFilter : undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
      include_cancelled: true,
      user_id: userIdFilter !== "all" ? userIdFilter : undefined,
      branch_id: branchIdFilter !== "all" ? branchIdFilter : undefined,
      search: debouncedSearch.trim() || undefined,
    }),
    [typeFilter, statusFilter, userIdFilter, branchIdFilter, debouncedSearch]
  );

  const fetchMonth = useCallback(async () => {
    setMonthLoading(true);
    setMonthError(null);
    setForbiddenError(null);
    try {
      const res = await salesCalendarService.getMonthlyCalendar({
        year,
        month,
        ...sharedFilterParams,
      });
      setMonthData(res);
    } catch (err: any) {
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Failed to load sales calendar.";
      if (status === 403) {
        setForbiddenError(msg);
      } else {
        setMonthError(msg);
        toast.error(msg);
      }
    } finally {
      setMonthLoading(false);
    }
  }, [year, month, sharedFilterParams, toast]);

  const fetchSelectedDay = useCallback(async () => {
    if (!selectedDate) return;
    setDayLoading(true);
    setDayError(null);
    try {
      const res = await salesCalendarService.getDateEvents(selectedDate, sharedFilterParams);
      setDayData(res);
    } catch (err: any) {
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Failed to load events for this date.";
      if (status === 403) {
        setForbiddenError(msg);
      } else {
        setDayError(msg);
      }
    } finally {
      setDayLoading(false);
    }
  }, [selectedDate, sharedFilterParams]);

  useEffect(() => {
    fetchMonth();
  }, [fetchMonth]);

  useEffect(() => {
    fetchSelectedDay();
  }, [fetchSelectedDay]);

  const monthInputValue = `${year}-${String(month).padStart(2, "0")}`;

  const handleStepMonth = (delta: number) => {
    let nextMonth = month + delta;
    let nextYear = year;
    if (nextMonth < 1) {
      nextMonth = 12;
      nextYear -= 1;
    } else if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }
    setYear(nextYear);
    setMonth(nextMonth);
    setSelectedDate(toDateStr(nextYear, nextMonth, 1));
  };

  const handleMonthInputChange = (val: string) => {
    const match = val.match(/^(\d{4})-(\d{2})$/);
    if (!match) return;
    const nextYear = Number(match[1]);
    const nextMonth = Number(match[2]);
    if (nextYear >= 2000 && nextMonth >= 1 && nextMonth <= 12) {
      setYear(nextYear);
      setMonth(nextMonth);
      setSelectedDate(toDateStr(nextYear, nextMonth, 1));
    }
  };

  const handleJumpToday = () => {
    const t = new Date();
    const y = t.getFullYear();
    const m = t.getMonth() + 1;
    const str = getTodayStr();
    setYear(y);
    setMonth(m);
    setSelectedDate(str);
  };

  const handleCellClick = (dateStr: string, isCurrentMonth: boolean) => {
    setSelectedDate(dateStr);
    if (!isCurrentMonth) {
      const [y, m] = dateStr.split("-").map(Number);
      if (y && m) {
        setYear(y);
        setMonth(m);
      }
    }
  };

  const handleResetFilters = () => {
    setTypeFilter("all");
    setStatusFilter("all");
    setUserIdFilter("all");
    setBranchIdFilter("all");
    setSearch("");
  };

  const hasActiveFilters =
    typeFilter !== "all" ||
    statusFilter !== "all" ||
    userIdFilter !== "all" ||
    branchIdFilter !== "all" ||
    Boolean(search.trim());

  const gridCells = useMemo(() => getMonthGridDays(year, month), [year, month]);
  const canViewDetails = monthData?.can_view_details ?? dayData?.can_view_details ?? false;
  const canViewInventory = monthData?.can_view_inventory ?? dayData?.can_view_inventory ?? false;

  const handleInventoryUpdated = useCallback(
    (res: SalesPlanInventoryStatusResponse) => {
      setActiveEventModal((prev) =>
        prev && (prev.plan_id || prev.id) === res.plan_id
          ? {
              ...prev,
              inventory_status: res.inventory_status,
              inventory_status_display: res.inventory_status_display,
              inventory_notes: res.inventory_notes,
              inventory_updated_by: res.inventory_updated_by,
              inventory_updated_by_name: res.inventory_updated_by_name,
              inventory_updated_at: res.inventory_updated_at,
              inventory_24h_reminder_sent: res.inventory_24h_reminder_sent,
              inventory_items: res.inventory_items ?? prev.inventory_items,
            }
          : prev
      );
      fetchSelectedDay();
      fetchMonth();
    },
    [fetchSelectedDay, fetchMonth]
  );

  if (forbiddenError) {
    return (
      <div className="space-y-6 pb-10">
        <PageHeader title="Sales Events Calendar" />
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center max-w-xl mx-auto space-y-3">
          <ShieldAlert className="w-10 h-10 text-destructive mx-auto" />
          <h3 className="text-base font-bold text-foreground">Access Restricted</h3>
          <p className="text-sm text-muted-foreground">{forbiddenError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <PageHeader
        title="Sales Events Calendar"
        subtitle="Track seminars, education fairs, school visits, and field events across the organization"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {monthData && (
              <Badge
                variant="outline"
                className={
                  canViewDetails
                    ? "h-9 px-3 text-xs border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "h-9 px-3 text-xs border-amber-200 bg-amber-50 text-amber-800"
                }
              >
                {canViewDetails ? (
                  <>
                    <Eye className="w-3.5 h-3.5 mr-1.5" /> Full Detail Access
                  </>
                ) : canViewInventory ? (
                  <>
                    <Lock className="w-3.5 h-3.5 mr-1.5" /> Timing + Inventory Access
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 mr-1.5" /> Schedule Overview Only
                  </>
                )}
              </Badge>
            )}
            <Button type="button" variant="outline" size="sm" onClick={handleJumpToday} className="h-9">
              Today
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                fetchMonth();
                fetchSelectedDay();
              }}
              className="h-9 gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${monthLoading || dayLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Filters Toolbar */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9"
              onClick={() => handleStepMonth(-1)}
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Input
              type="month"
              value={monthInputValue}
              onChange={(e) => handleMonthInputChange(e.target.value)}
              className="h-9 w-44 text-xs sm:text-sm"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9"
              onClick={() => handleStepMonth(1)}
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
            <span className="hidden sm:inline text-sm font-semibold text-foreground ml-1">
              {monthData?.month_name} {year}
            </span>
          </div>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <X className="w-3.5 h-3.5" /> Reset Filters
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                canViewDetails
                  ? "Search title, venue, speaker, salesperson..."
                  : "Search event type, name, creator..."
              }
              className="h-9 pl-9 text-xs sm:text-sm"
            />
          </div>

          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-9 text-xs sm:text-sm">
              <SelectValue placeholder="Event Type" />
            </SelectTrigger>
            <SelectContent>
              {EVENT_TYPE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 text-xs sm:text-sm">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="grid grid-cols-2 gap-2">
            <Select value={userIdFilter} onValueChange={setUserIdFilter}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Salesperson" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Staff</SelectItem>
                {staffUsers.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={branchIdFilter} onValueChange={setBranchIdFilter}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Branch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Branches</SelectItem>
                {branches.map((b: any) => (
                  <SelectItem key={b.id || b.value} value={String(b.id || b.value)}>
                    {b.name || b.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Main Calendar + Day Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
          {monthLoading && !monthData ? (
            <div className="p-4 grid grid-cols-7 gap-2">
              {Array.from({ length: 35 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-lg" />
              ))}
            </div>
          ) : monthError ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-destructive font-medium">{monthError}</p>
              <Button type="button" size="sm" variant="outline" onClick={fetchMonth}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                {/* Weekday Header */}
                <div className="grid grid-cols-7 border-b border-border bg-muted/40">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="py-2.5 px-2 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wide"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Day Cells */}
                <div className="grid grid-cols-7 divide-x divide-y divide-border/70">
                  {gridCells.map((cell) => {
                    const dayBucket = cell.isCurrentMonth
                      ? monthData?.days?.[cell.dateStr]
                      : undefined;
                    const dayEvents = dayBucket?.events || [];
                    const isToday = cell.dateStr === todayStr;
                    const isSelected = cell.dateStr === selectedDate;
                    const visibleEvents = dayEvents.slice(0, 3);
                    const overflowCount = Math.max(0, dayEvents.length - visibleEvents.length);

                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onClick={() => handleCellClick(cell.dateStr, cell.isCurrentMonth)}
                        className={`min-h-[108px] p-1.5 text-left flex flex-col gap-1 transition-colors cursor-pointer focus:outline-none ${
                          !cell.isCurrentMonth
                            ? "bg-muted/20 text-muted-foreground/50 hover:bg-muted/35"
                            : isSelected
                              ? "bg-primary/8 ring-2 ring-inset ring-primary/70"
                              : "bg-card hover:bg-muted/30"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 px-0.5">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${
                              isToday
                                ? "bg-primary text-black font-bold"
                                : isSelected
                                  ? "text-primary font-bold"
                                  : cell.isCurrentMonth
                                    ? "text-foreground"
                                    : "text-muted-foreground/60"
                            }`}
                          >
                            {cell.dayNumber}
                          </span>
                          {dayEvents.length > 0 && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/15 text-primary-dark">
                              {dayEvents.length}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1 flex-1 w-full overflow-hidden">
                          {visibleEvents.map((ev) => {
                            const invBadge =
                              ev.can_view_inventory && ev.has_inventory
                                ? getInventoryStatusBadge(ev.inventory_status)
                                : null;
                            return (
                              <div
                                key={`${ev.id}-${cell.dateStr}`}
                                className={`px-1.5 py-0.5 rounded border text-[10px] leading-tight truncate flex items-center gap-1 ${getEventChipAccent(
                                  ev.type,
                                  ev.status
                                )}`}
                                title={`${ev.title || ev.name} (${ev.user_name})${
                                  invBadge ? ` • Inventory: ${ev.inventory_status_display || invBadge.label}` : ""
                                }`}
                              >
                                {invBadge && (
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${invBadge.dotClassName}`}
                                  />
                                )}
                                <span className="truncate">
                                  {ev.start_time && (
                                    <span className="font-semibold mr-1">
                                      {formatCalendarTime(ev.start_time)}
                                    </span>
                                  )}
                                  {ev.title || ev.name || ev.type}
                                </span>
                              </div>
                            );
                          })}
                          {overflowCount > 0 && (
                            <div className="text-[10px] font-medium text-muted-foreground px-1">
                              +{overflowCount} more
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="xl:col-span-4 xl:sticky xl:top-20">
          <SalesCalendarDayPanel
            selectedDate={selectedDate}
            dayData={dayData}
            loading={dayLoading}
            error={dayError}
            onRetry={fetchSelectedDay}
            onSelectEvent={(ev) => setActiveEventModal(ev)}
            onInventoryUpdated={handleInventoryUpdated}
          />
        </div>
      </div>

      <SalesCalendarEventModal
        event={activeEventModal}
        open={Boolean(activeEventModal)}
        onOpenChange={(open) => !open && setActiveEventModal(null)}
        onInventoryUpdated={handleInventoryUpdated}
      />
    </div>
  );
}
