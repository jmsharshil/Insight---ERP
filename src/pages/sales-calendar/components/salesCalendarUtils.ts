export interface MonthGridCell {
  dateStr: string;
  dayNumber: number;
  isCurrentMonth: boolean;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

export function toDateStr(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function getTodayStr(): string {
  const now = new Date();
  return toDateStr(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Formats HH:mm[:ss] 24-hour strings into readable 12-hour strings (e.g. "09:30 AM").
 */
export function formatCalendarTime(timeStr?: string | null): string {
  if (!timeStr) return "";
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return String(timeStr);
  const hour24 = Number(match[1]);
  const minutes = match[2];
  if (Number.isNaN(hour24)) return String(timeStr);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

export function formatTimeRange(start?: string | null, end?: string | null): string {
  const s = formatCalendarTime(start);
  const e = formatCalendarTime(end);
  if (s && e) return `${s} – ${e}`;
  if (s) return `From ${s}`;
  if (e) return `Until ${e}`;
  return "Timing TBD";
}

/**
 * Parses both "YYYY-MM-DD HH:mm:ss" and ISO timestamps ("YYYY-MM-DDTHH:mm:ss+05:30").
 */
export function formatFlexibleDateTime(value?: string | null): string {
  if (!value) return "—";
  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function getEventStatusBadge(status?: string): { label: string; className: string } {
  const normalized = (status || "").toLowerCase();
  switch (normalized) {
    case "scheduled":
      return {
        label: "Scheduled",
        className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300",
      };
    case "ongoing":
      return {
        label: "Ongoing",
        className: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
      };
    case "completed":
      return {
        label: "Completed",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
      };
    case "pending":
      return {
        label: "Pending",
        className: "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/40 dark:text-orange-300",
      };
    case "cancelled":
      return {
        label: "Cancelled",
        className: "bg-rose-50 text-rose-700 border-rose-200 line-through dark:bg-rose-950/40 dark:text-rose-300",
      };
    default:
      return {
        label: status || "Unknown",
        className: "bg-muted text-muted-foreground border-border",
      };
  }
}

export function getInventoryStatusBadge(status?: string): {
  label: string;
  className: string;
  dotClassName: string;
} {
  const normalized = (status || "").toLowerCase();
  switch (normalized) {
    case "ready":
      return {
        label: "Ready",
        className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300",
        dotClassName: "bg-emerald-500",
      };
    case "not_ready":
      return {
        label: "Not Ready",
        className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300",
        dotClassName: "bg-rose-500",
      };
    case "pending":
    default:
      return {
        label: "Pending",
        className: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300",
        dotClassName: "bg-amber-500",
      };
  }
}

export function getEventChipAccent(type?: string, status?: string): string {
  if ((status || "").toLowerCase() === "cancelled") {
    return "bg-rose-50/90 text-rose-700 border-rose-200 line-through";
  }
  const t = (type || "").toLowerCase();
  if (t.includes("seminar")) {
    return "bg-amber-50 text-amber-900 border-amber-200/80 hover:bg-amber-100/80";
  }
  if (t.includes("fair") || t.includes("exhibition")) {
    return "bg-violet-50 text-violet-900 border-violet-200/80 hover:bg-violet-100/80";
  }
  if (t.includes("school")) {
    return "bg-sky-50 text-sky-900 border-sky-200/80 hover:bg-sky-100/80";
  }
  return "bg-emerald-50 text-emerald-900 border-emerald-200/80 hover:bg-emerald-100/80";
}

/**
 * Generates a 6-row (or 5-row when exact) Sunday–Saturday calendar matrix for a given year/month.
 */
export function getMonthGridDays(year: number, month: number): MonthGridCell[] {
  const firstDayDow = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const prevMonthDays = new Date(Date.UTC(year, month - 1, 0)).getUTCDate();

  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;

  const cells: MonthGridCell[] = [];

  for (let i = firstDayDow - 1; i >= 0; i--) {
    const dayNumber = prevMonthDays - i;
    cells.push({
      dateStr: toDateStr(prevYear, prevMonth, dayNumber),
      dayNumber,
      isCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateStr: toDateStr(year, month, day),
      dayNumber: day,
      isCurrentMonth: true,
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    cells.push({
      dateStr: toDateStr(nextYear, nextMonth, nextDay),
      dayNumber: nextDay,
      isCurrentMonth: false,
    });
    nextDay++;
  }

  return cells;
}
