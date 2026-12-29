import { deleteToken, getToken, onMessage, type MessagePayload } from "firebase/messaging";
import { axiosRequest } from "@/service/axiosRequest";
import { API } from "@/service/api";
import {
  firebaseVapidKey,
  getFirebaseMessaging,
  isFirebaseConfigured,
} from "@/firebase";

const BASE_URL = import.meta.env.VITE_APP_BASE_URL || "";
const OPT_IN_STORAGE_KEY = "Insight_Web_Push_Enabled";
export const WEB_PUSH_CHANGED_EVENT = "insight:web-push-changed";

function notifyWebPushChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(WEB_PUSH_CHANGED_EVENT));
  }
}

function getStoredLoginData(): { access?: string; refresh?: string } | null {
  try {
    const raw = localStorage.getItem("Insight_Login_Data");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getAccessToken(): string | null {
  return getStoredLoginData()?.access || null;
}

function getRefreshToken(): string | null {
  return getStoredLoginData()?.refresh || null;
}

function getAuthHeaders(tokenOverride?: string): Record<string, string> {
  const token = tokenOverride || getAccessToken();
  if (!token) {
    throw new Error("You must be signed in to manage desktop notifications.");
  }
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export function isBrowserPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator
  );
}

export function hasBrowserPushOptIn(): boolean {
  try {
    return localStorage.getItem(OPT_IN_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function setBrowserPushOptIn(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem(OPT_IN_STORAGE_KEY, "true");
    } else {
      localStorage.removeItem(OPT_IN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  notifyWebPushChanged();
}

async function getSwRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js");
  const registration =
    existing || (await navigator.serviceWorker.register("/firebase-messaging-sw.js"));
  await navigator.serviceWorker.ready;
  return registration;
}

/**
 * Safely reads the current browser's FCM token without triggering a permission prompt.
 */
export async function getCurrentBrowserFcmToken(): Promise<string | null> {
  if (!isBrowserPushSupported() || !isFirebaseConfigured()) return null;
  if (Notification.permission !== "granted") return null;

  try {
    const messaging = await getFirebaseMessaging();
    if (!messaging) return null;
    const existingReg = await navigator.serviceWorker.getRegistration(
      "/firebase-messaging-sw.js"
    );
    if (!existingReg) return null;
    return await getToken(messaging, {
      vapidKey: firebaseVapidKey,
      serviceWorkerRegistration: existingReg,
    });
  } catch {
    return null;
  }
}

let enableInFlight: Promise<{
  token: string;
  permission: NotificationPermission;
}> | null = null;

export async function enableBrowserNotifications(): Promise<{
  token: string;
  permission: NotificationPermission;
}> {
  if (enableInFlight) {
    return enableInFlight;
  }

  enableInFlight = (async () => {
    if (!isBrowserPushSupported()) {
      throw new Error("This browser does not support desktop push notifications.");
    }

    if (!isFirebaseConfigured()) {
      throw new Error(
        "Firebase Web Push config is not configured yet. Update VITE_FIREBASE_* values in .env."
      );
    }

    const messaging = await getFirebaseMessaging();
    if (!messaging) {
      throw new Error("Firebase Messaging is not supported in this browser.");
    }

    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setBrowserPushOptIn(false);
      throw new Error(
        permission === "denied"
          ? "Notifications are blocked in your browser settings. Please allow notifications for this site."
          : "Notification permission was not granted."
      );
    }

    const registration = await getSwRegistration();
    const browserToken = await getToken(messaging, {
      vapidKey: firebaseVapidKey,
      serviceWorkerRegistration: registration,
    });

    if (!browserToken) {
      throw new Error("Firebase did not return a browser notification token.");
    }

    await axiosRequest({
      baseURL: BASE_URL,
      method: "POST",
      url: API.AUTH.FCM_WEB_REGISTER,
      headers: getAuthHeaders(),
      data: {
        token: browserToken,
        browser: navigator.userAgent.slice(0, 255),
        device_name: (navigator.platform || "Desktop browser").slice(0, 100),
      },
      timeout: 15000,
    });

    setBrowserPushOptIn(true);
    return { token: browserToken, permission };
  })();

  try {
    return await enableInFlight;
  } finally {
    enableInFlight = null;
  }
}

/**
 * Automatically registers this browser's FCM token on login (without failing the UI if denied/blocked).
 */
export async function syncBrowserNotificationsOnLogin(): Promise<void> {
  if (!isBrowserPushSupported() || !isFirebaseConfigured()) return;
  if (!getAccessToken()) return;
  if (Notification.permission === "denied") return;

  try {
    await enableBrowserNotifications();
  } catch {
    // Non-blocking on login (e.g., if browser denies ungesture prompt or user declines)
  }
}

export async function disableBrowserNotifications({
  removeFirebaseToken = true,
}: { removeFirebaseToken?: boolean } = {}): Promise<void> {
  if (!isBrowserPushSupported()) {
    setBrowserPushOptIn(false);
    return;
  }

  const messaging = await getFirebaseMessaging();
  const currentToken = await getCurrentBrowserFcmToken();

  if (currentToken && getAccessToken()) {
    await axiosRequest({
      baseURL: BASE_URL,
      method: "POST",
      url: API.AUTH.FCM_WEB_UNREGISTER,
      headers: getAuthHeaders(),
      data: { token: currentToken },
      timeout: 10000,
    });
  }

  if (removeFirebaseToken && messaging) {
    try {
      await deleteToken(messaging);
    } catch {
      // Ignore deleteToken errors
    }
  }

  setBrowserPushOptIn(false);
}

/**
 * Unregisters this browser's Web FCM token and calls POST /api/auth/logout/
 * BEFORE localStorage tokens are cleared.
 */
export async function logoutWithSessionCleanup(): Promise<void> {
  const accessToken = getAccessToken();
  const refreshToken = getRefreshToken();

  let browserToken: string | null = null;
  try {
    browserToken = await Promise.race([
      getCurrentBrowserFcmToken(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 800)),
    ]);
  } catch {
    browserToken = null;
  }

  if (accessToken) {
    const headers = getAuthHeaders(accessToken);
    const tasks: Promise<unknown>[] = [];

    if (browserToken) {
      tasks.push(
        axiosRequest({
          baseURL: BASE_URL,
          method: "POST",
          url: API.AUTH.FCM_WEB_UNREGISTER,
          headers,
          data: { token: browserToken },
          timeout: 5000,
        })
      );
    }

    const logoutBody: Record<string, string> = {};
    if (browserToken) logoutBody.token = browserToken;
    if (refreshToken) logoutBody.refresh = refreshToken;

    tasks.push(
      axiosRequest({
        baseURL: BASE_URL,
        method: "POST",
        url: API.AUTH.LOGOUT,
        headers,
        data: logoutBody,
        timeout: 5000,
      })
    );

    try {
      await Promise.race([
        Promise.allSettled(tasks),
        new Promise<void>((resolve) => setTimeout(resolve, 2000)),
      ]);
    } catch {
      // Proceed with local logout even if network calls fail
    }
  }

  if (browserToken) {
    try {
      const messaging = await getFirebaseMessaging();
      if (messaging) await deleteToken(messaging);
    } catch {
      // Ignore deleteToken errors
    }
  }

  setBrowserPushOptIn(false);
}

export async function listenForForegroundMessages(
  callback: (payload: MessagePayload) => void
): Promise<() => void> {
  if (!isBrowserPushSupported() || !isFirebaseConfigured()) {
    return () => {};
  }

  const messaging = await getFirebaseMessaging();
  if (!messaging) {
    return () => {};
  }

  return onMessage(messaging, callback);
}
