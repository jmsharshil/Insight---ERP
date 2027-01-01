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
  scholarship_approval_pending: "/crm?tab=scholarships",
  scholarship_approved: "/crm?tab=scholarships",
  scholarship_rejected: "/crm?tab=scholarships",
  sales_plan_reminder: "/crm?tab=field-activities",
  sales_plan_custom_reminder: "/crm?tab=field-activities",
  sales_attendance_approval: "/crm?tab=field-activities",
  sales_plan_inventory_ready: "/sales-calendar",
  sales_plan_inventory_not_ready: "/sales-calendar",
  frontdesk_inventory_24h_reminder: "/sales-calendar",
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

  const cleanPath = trimmed.replace(/\/+$/, "");
  if (cleanPath === "/attendance/violations" || cleanPath === "/attendance/employee/violations") {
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

export interface NotificationTypeOption {
  value: string;
  label: string;
}

export const SUPER_ADMIN_NOTIFICATION_TYPES: NotificationTypeOption[] = [
  { value: "all", label: "All Types" },
  { value: "attendance", label: "Attendance" },
  { value: "payroll", label: "Payroll" },
  { value: "leave", label: "Leave" },
  { value: "chat", label: "Chat" },
  { value: "inventory", label: "Inventory" },
  { value: "support", label: "Support" },
];

export const SUPER_ADMIN_TYPE_VALUES = new Set(
  SUPER_ADMIN_NOTIFICATION_TYPES.map((t) => t.value),
);

export const NOTIFICATION_TYPES: NotificationTypeOption[] = [
  { value: "all", label: "All Types" },
  { value: "system", label: "System" },
  { value: "authentication", label: "Authentication" },
  { value: "admission", label: "Admission" },
  { value: "attendance", label: "Attendance" },
  { value: "timetable", label: "Timetable" },
  { value: "chat", label: "Chat" },
  { value: "exam", label: "Exam" },
  { value: "fees", label: "Fees" },
  { value: "inventory", label: "Inventory" },
  { value: "leads", label: "Leads" },
  { value: "leave", label: "Leave" },
  { value: "payroll", label: "Payroll" },
  { value: "results", label: "Results" },
  { value: "support", label: "Support" },
];

/**
 * Returns the notification type tabs visible for the current user role.
 */
export function getVisibleNotificationTypes(isSuperAdmin: boolean): NotificationTypeOption[] {
  return isSuperAdmin ? SUPER_ADMIN_NOTIFICATION_TYPES : NOTIFICATION_TYPES;
}
