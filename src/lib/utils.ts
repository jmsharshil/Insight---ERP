import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date | null | undefined, pattern = "dd MMM yyyy") {
  if (!date) return "-";
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (parsed instanceof Date && isNaN(parsed.getTime())) {
    return "-";
  }
  return format(parsed, pattern);
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Converts a Date or ISO timestamp into "YYYY-MM-DDTHH:mm" in IST (Asia/Kolkata)
 * for `<input type="datetime-local" />`.
 */
export function toISTDateTimeLocal(input?: string | Date | null): string {
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return "";
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(trimmed)) {
      return trimmed.slice(0, 16);
    }
  }
  const date = input ? (typeof input === "string" ? new Date(input) : input) : new Date();
  if (isNaN(date.getTime())) return "";

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
}

/**
 * Converts an IST "YYYY-MM-DDTHH:mm" datetime-local string to a UTC ISO timestamp.
 */
export function istDateTimeLocalToISO(localStr?: string | null): string {
  if (!localStr || !localStr.trim()) return new Date().toISOString();
  const trimmed = localStr.trim();
  const hasTz = /[zZ]$|[+-]\d{2}:?\d{2}$/.test(trimmed);
  const parsed = new Date(hasTz ? trimmed : `${trimmed}+05:30`);
  return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function getAvailableYears(course: string, attempt: string, groupModule?: string): string[] {
  const current = new Date();
  const currentYear = current.getFullYear();
  const currentMonth = current.getMonth();
  
  let firstValidYear = currentYear;

  const isCseet = course === "cseet" || course.includes("cseet");

  if (isCseet) {
    if (attempt === "june") {
      if (currentMonth > 0) firstValidYear = currentYear + 1;
    } else if (attempt === "oct") {
      if (currentMonth > 4) firstValidYear = currentYear + 1;
    } else if (attempt === "feb") {
      if (currentMonth > 9) firstValidYear = currentYear + 2;
      else firstValidYear = currentYear + 1;
    }
  } else {
    if (attempt === "june") {
      if (groupModule === "both" || groupModule === "full" || !groupModule) {
        if (currentMonth > 10) firstValidYear = currentYear + 2;
        else firstValidYear = currentYear + 1;
      } else {
        if (currentMonth > 0) firstValidYear = currentYear + 1;
      }
    } else if (attempt === "dec") {
      if (groupModule === "both" || groupModule === "full" || !groupModule) {
        if (currentMonth > 4) firstValidYear = currentYear + 1;
      } else {
        if (currentMonth > 6) firstValidYear = currentYear + 1;
      }
    }
  }

  return [firstValidYear, firstValidYear + 1, firstValidYear + 2, firstValidYear + 3].map(String);
}

