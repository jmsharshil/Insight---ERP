export const FILTER_STORAGE_PREFIX = "insight_filters:";

/**
 * Builds a user-scoped sessionStorage key so filters stay isolated per user on shared browsers.
 */
export function getFilterStorageKey(pageKey: string, userId?: string | null): string {
  return userId
    ? `${FILTER_STORAGE_PREFIX}${userId}:${pageKey}`
    : `${FILTER_STORAGE_PREFIX}${pageKey}`;
}

/**
 * Loads persisted filter values from sessionStorage, merging only known keys from `defaults`.
 */
export function loadPersistedFilters<T extends Record<string, any>>(
  storageKey: string,
  defaults: T,
): T {
  try {
    if (typeof sessionStorage === "undefined") return defaults;
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return defaults;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return defaults;
    }

    const result: Record<string, any> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      if (Object.prototype.hasOwnProperty.call(parsed, key)) {
        const savedVal = parsed[key];
        const defaultVal = defaults[key];
        if (savedVal === undefined) continue;
        if (Array.isArray(defaultVal) && !Array.isArray(savedVal)) continue;
        result[key] = savedVal;
      }
    }
    return result as T;
  } catch {
    // Ignore storage/parse errors
  }
  return defaults;
}

/**
 * Persists filter values to sessionStorage for the active browser tab.
 */
export function savePersistedFilters<T extends Record<string, any>>(
  storageKey: string,
  values: T,
): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    sessionStorage.setItem(storageKey, JSON.stringify(values));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Removes persisted filter values for a specific storage key.
 */
export function clearPersistedFilters(storageKey: string): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    sessionStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Clears all persisted filter keys from sessionStorage (called on sign-out).
 */
export function clearAllPersistedFilters(prefix: string = FILTER_STORAGE_PREFIX): void {
  try {
    if (typeof sessionStorage === "undefined") return;
    const keysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(prefix)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Ignore storage errors
  }
}
