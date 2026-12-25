/* global importScripts, firebase, self */

importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js");

try {
  importScripts("/firebase-sw-config.js");
} catch {
  // Config script unavailable; handled below
}

const isPlaceholderValue = (val) => {
  if (!val || typeof val !== "string") return true;
  const trimmed = val.trim();
  return !trimmed || /^(your_|your-|YOUR_)/i.test(trimmed);
};

const swConfig = self.__FIREBASE_CONFIG__ || {};
const hasValidSwConfig =
  !isPlaceholderValue(swConfig.apiKey) &&
  !isPlaceholderValue(swConfig.projectId) &&
  !isPlaceholderValue(swConfig.messagingSenderId) &&
  !isPlaceholderValue(swConfig.appId);

const SW_FALLBACK_ROUTE_MAP = {
  checkin_delay_30: "/attendance",
  test_notification: "/",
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

function resolveSwRoute(rawRoute) {
  const trimmed = typeof rawRoute === "string" ? rawRoute.trim() : "";
  if (!trimmed) return "/";

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    if (trimmed === "/queries") return "/support";
    if (trimmed.startsWith("/queries/")) return `/support${trimmed}`;
    if (trimmed.startsWith("/insight/admissions/")) return trimmed.replace(/^\/insight/, "");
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
    if (trimmed.startsWith("/sales/odometer-readings/")) return "/payroll?tab=odometer";
    const cleanPath = trimmed.replace(/\/+$/, "");
    if (cleanPath === "/attendance/violations" || cleanPath === "/attendance/employee/violations") {
      return "/attendance?tab=violations";
    }
    return trimmed;
  }

  const normalizedKey = trimmed.toLowerCase();
  if (normalizedKey in SW_FALLBACK_ROUTE_MAP) {
    return SW_FALLBACK_ROUTE_MAP[normalizedKey];
  }
  return "/";
}

if (hasValidSwConfig) {
  firebase.initializeApp(swConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    // Django sends both `notification` and `webpush.notification`, so the browser
    // already renders background popups automatically. Skip manual display to avoid duplicates.
    if (payload.notification) {
      return;
    }

    const notificationTitle = payload.data?.title || "Insight ERP Notification";
    const route = payload.data?.route || payload.data?.url || "/";
    const notificationOptions = {
      body: payload.data?.body || "",
      icon: "/favicon.png",
      badge: "/favicon.png",
      data: {
        route,
      },
    };

    return self.registration.showNotification(notificationTitle, notificationOptions);
  });
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const fcmData = event.notification.data?.FCM_MSG?.data;
  const rawRoute =
    fcmData?.route ||
    event.notification.data?.route ||
    fcmData?.url ||
    event.notification.data?.url ||
    "/";

  const resolvedRoute = resolveSwRoute(rawRoute);
  const targetUrl = new URL(resolvedRoute, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          return client.focus().then((focused) => {
            if (focused && "navigate" in focused && focused.url !== targetUrl) {
              return focused.navigate(targetUrl);
            }
            return focused;
          });
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
