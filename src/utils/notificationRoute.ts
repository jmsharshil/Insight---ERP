export interface NotificationRouteInput {
  route?: string | null;
  notificationType?: string | null;
  data?: Record<string, any> | null;
}

/**
 * Maps backend fallback `route` type strings to valid frontend routes.
 * `null` indicates a non-navigable informational notification.
 */
const FALLBACK_ROUTE_MAP: Record<string, string | null> = {
  checkin_delay_30: "/attendance",
  test_notification: null,
  timetable_publish: "/timetable",
  lead_assigned: "/crm",
  lead_transferred: "/crm",
  sales_plan_reminder: "/crm?tab=field-activities",
  sales_plan_custom_reminder: "/crm?tab=field-activities",
  sales_attendance_approval: "/crm?tab=field-activities",
  monthly_odometer_approved: "/payroll?tab=odometer",
  monthly_odometer_rejected: "/payroll?tab=odometer",
  public_holiday: "/leave",
  exam_result: "/results",
};

/**
 * Fallback module routes when backend `route` is empty (`""`).
 */
const TYPE_DEFAULT_ROUTE_MAP: Record<string, string | null> = {
  admission: "/students",
  attendance: "/attendance",
  timetable: "/timetable",
  chat: "/chat",
  exam: "/exams",
  fees: "/fees",
  inventory: "/inventory",
  leads: "/crm",
  leave: "/leave",
  payroll: "/payroll",
  results: "/results",
  support: "/support",
  system: null,
  authentication: null,
};

/**
 * Translates explicit backend URL paths into matching frontend React Router paths.
 */
function normalizeExplicitPath(path: string): string {
  const trimmed = path.trim();

  if (trimmed === "/queries") {
    return "/support";
  }

  if (trimmed.startsWith("/queries/")) {
    return `/support${trimmed}`;
  }

  if (trimmed.startsWith("/insight/admissions/")) {
    return trimmed.replace(/^\/insight/, "");
  }

  if (trimmed.startsWith("/leads/")) {
    const leadId = trimmed.slice("/leads/".length).split("/")[0];
    return leadId ? `/crm?leadId=${encodeURIComponent(leadId)}` : "/crm";
  }

  if (trimmed.startsWith("/chat/")) {
    const roomId = trimmed.slice("/chat/".length).split("/")[0];
    return roomId ? `/chat?roomId=${encodeURIComponent(roomId)}` : "/chat";
  }

  if (trimmed.startsWith("/inventory/allocations/")) {
    const allocationId = trimmed.slice("/inventory/allocations/".length).split("/")[0];
    return allocationId
      ? `/inventory?tab=allocations&allocationId=${encodeURIComponent(allocationId)}`
      : "/inventory?tab=allocations";
  }

  if (trimmed.startsWith("/sales/odometer-readings/")) {
    return "/payroll?tab=odometer";
  }

  if (trimmed === "/attendance/violations") {
    return "/attendance?tab=violations";
  }

  return trimmed;
}

/**
 * Resolves any backend notification (`route`, `notification_type`, `data.url`)
 * into a safe frontend React Router destination or `null` when non-navigable.
 */
export function resolveNotificationRoute({
  route,
  notificationType,
  data,
}: NotificationRouteInput): string | null {
  const dataUrl = typeof data?.url === "string" ? data.url.trim() : "";
  if (dataUrl.startsWith("/")) {
    return normalizeExplicitPath(dataUrl);
  }

  const rawRoute = typeof route === "string" ? route.trim() : "";
  if (rawRoute) {
    if (rawRoute.startsWith("/")) {
      return normalizeExplicitPath(rawRoute);
    }

    const normalizedKey = rawRoute.toLowerCase();
    if (normalizedKey in FALLBACK_ROUTE_MAP) {
      return FALLBACK_ROUTE_MAP[normalizedKey];
    }
  }

  const normalizedType = typeof notificationType === "string" ? notificationType.trim().toLowerCase() : "";
  if (normalizedType && normalizedType in TYPE_DEFAULT_ROUTE_MAP) {
    return TYPE_DEFAULT_ROUTE_MAP[normalizedType];
  }

  return null;
}
