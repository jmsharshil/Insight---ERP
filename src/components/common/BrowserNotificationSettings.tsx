import { useEffect, useState } from "react";
import { AlertCircle, BellOff, BellRing, CheckCircle2, Loader2, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { isFirebaseConfigured } from "@/firebase";
import {
  disableBrowserNotifications,
  enableBrowserNotifications,
  hasBrowserPushOptIn,
  isBrowserPushSupported,
  WEB_PUSH_CHANGED_EVENT,
} from "@/service/webPushService";
import { useToast } from "@/hooks/useToast";
import { extractApiError } from "@/pages/incentives/components/incentiveUtils";

export default function BrowserNotificationSettings() {
  const toast = useToast();
  const supported = isBrowserPushSupported();
  const configured = isFirebaseConfigured();

  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(() =>
    supported ? Notification.permission : "unsupported"
  );
  const [optedIn, setOptedIn] = useState<boolean>(() => hasBrowserPushOptIn());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supported) return;
    const syncState = () => {
      setPermission(Notification.permission);
      setOptedIn(hasBrowserPushOptIn());
    };
    syncState();
    window.addEventListener(WEB_PUSH_CHANGED_EVENT, syncState);

    let permStatus: PermissionStatus | null = null;
    if ("permissions" in navigator) {
      navigator.permissions
        .query({ name: "notifications" })
        .then((status) => {
          permStatus = status;
          status.onchange = syncState;
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener(WEB_PUSH_CHANGED_EVENT, syncState);
      if (permStatus) permStatus.onchange = null;
    };
  }, [supported]);

  const isEnabled = supported && configured && permission === "granted" && optedIn;
  const isBlocked = supported && permission === "denied";

  const handleEnable = async () => {
    setLoading(true);
    try {
      const res = await enableBrowserNotifications();
      setPermission(res.permission);
      setOptedIn(true);
      toast.success("Desktop notifications enabled on this browser.");
    } catch (err: any) {
      if (supported) setPermission(Notification.permission);
      toast.error(extractApiError(err, err?.message || "Could not enable desktop notifications."));
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async () => {
    setLoading(true);
    try {
      await disableBrowserNotifications({ removeFirebaseToken: true });
      setOptedIn(false);
      toast.success("Desktop notifications disabled for this browser.");
    } catch (err: any) {
      toast.error(extractApiError(err, err?.message || "Could not disable desktop notifications."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
            isEnabled
              ? "bg-emerald-500/15 text-emerald-600"
              : isBlocked
                ? "bg-destructive/10 text-destructive"
                : "bg-primary/10 text-primary"
          }`}
        >
          {isEnabled ? (
            <BellRing className="w-4 h-4" />
          ) : isBlocked ? (
            <BellOff className="w-4 h-4" />
          ) : (
            <Monitor className="w-4 h-4" />
          )}
        </div>
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-foreground">
              Desktop / Laptop Push Notifications
            </h3>
            {!supported ? (
              <Badge variant="outline" className="text-[10px]">
                Unsupported Browser
              </Badge>
            ) : !configured ? (
              <Badge
                variant="outline"
                className="text-[10px] bg-amber-500/10 text-amber-700 border-amber-500/30 gap-1"
              >
                <AlertCircle className="w-3 h-3" />
                Firebase Config Needed
              </Badge>
            ) : isEnabled ? (
              <Badge
                variant="outline"
                className="text-[10px] bg-emerald-500/10 text-emerald-700 border-emerald-500/30 gap-1"
              >
                <CheckCircle2 className="w-3 h-3" />
                Enabled
              </Badge>
            ) : isBlocked ? (
              <Badge
                variant="outline"
                className="text-[10px] bg-destructive/10 text-destructive border-destructive/30"
              >
                Blocked in Browser
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-[10px]">
                Off on this device
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {!supported
              ? "Your current browser does not support desktop Web Push notifications."
              : !configured
                ? "Add your Firebase Web config and VAPID key in .env to activate desktop notifications."
                : isBlocked
                  ? "Notifications are blocked. Allow notifications for this site in your browser address bar settings."
                  : isEnabled
                    ? "You will receive desktop popups on this laptop/PC even when the portal tab is in the background."
                    : "Turn on desktop alerts to get instant popups like Teams or WhatsApp while working on your laptop."}
          </p>
        </div>
      </div>

      {supported && configured && (
        <div className="flex items-center gap-2 shrink-0">
          {isEnabled ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDisable}
              disabled={loading}
              className="gap-1.5 text-xs"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BellOff className="w-3.5 h-3.5" />}
              Disable on this browser
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={handleEnable}
              disabled={loading || isBlocked}
              className="gap-1.5 text-xs"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BellRing className="w-3.5 h-3.5" />}
              Enable Desktop Alerts
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
