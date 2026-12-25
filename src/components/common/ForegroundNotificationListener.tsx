import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { isFirebaseConfigured } from "@/firebase";
import {
  enableBrowserNotifications,
  hasBrowserPushOptIn,
  isBrowserPushSupported,
  listenForForegroundMessages,
} from "@/service/webPushService";
import { resolveNotificationRoute } from "@/utils/notificationRoute";

export default function ForegroundNotificationListener() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;
    if (!isBrowserPushSupported() || !isFirebaseConfigured()) return;

    // Refresh association silently on sign-in / reload only if the user already opted in
    if (Notification.permission === "granted" && hasBrowserPushOptIn()) {
      enableBrowserNotifications().catch(() => {
        // Silent best-effort refresh
      });
    }

    let unsubscribe: (() => void) | undefined;
    let active = true;

    listenForForegroundMessages((payload) => {
      const title =
        payload.notification?.title ||
        payload.data?.title ||
        "New Notification";
      const body =
        payload.notification?.body ||
        payload.data?.body ||
        "";

      const resolvedRoute = resolveNotificationRoute({
        route: payload.data?.route || payload.data?.url,
        notificationType: payload.data?.notification_type,
        data: payload.data,
      });

      toast.info(title, {
        description: body || undefined,
        duration: 5000,
        action: resolvedRoute
          ? {
              label: "View",
              onClick: () => navigate(resolvedRoute),
            }
          : undefined,
      });

      window.dispatchEvent(
        new CustomEvent("insight:fcm-received", { detail: payload })
      );
    })
      .then((stop) => {
        if (!active) {
          stop?.();
        } else {
          unsubscribe = stop;
        }
      })
      .catch(() => {
        // Ignore non-fatal messaging initialization errors
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [isAuthenticated, user?.id, navigate]);

  return null;
}
