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

function getAccessToken(): string | null {
  try {
    const raw = localStorage.getItem("Insight_Login_Data");
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.access || null;
  } catch {
    return null;
  }
}

function getAuthHeaders(): Record<string, string> {
  const token = getAccessToken();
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
}

async function getSwRegistration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js");
  const registration =
    existing || (await navigator.serviceWorker.register("/firebase-messaging-sw.js"));
  await navigator.serviceWorker.ready;
  return registration;
}

export async function enableBrowserNotifications(): Promise<{
  token: string;
  permission: NotificationPermission;
}> {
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
}

export async function disableBrowserNotifications({
  removeFirebaseToken = true,
}: { removeFirebaseToken?: boolean } = {}): Promise<void> {
  if (!isBrowserPushSupported()) {
    setBrowserPushOptIn(false);
    return;
  }

  const messaging = await getFirebaseMessaging();
  let currentToken: string | null = null;

  if (messaging) {
    try {
      const existingReg = await navigator.serviceWorker.getRegistration(
        "/firebase-messaging-sw.js"
      );
      if (existingReg) {
        currentToken = await getToken(messaging, {
          vapidKey: firebaseVapidKey,
          serviceWorkerRegistration: existingReg,
        });
      }
    } catch {
      // Ignore getToken failure if already expired/revoked
    }
  }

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
