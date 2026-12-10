export type FieldErrors<K extends string = string> = Partial<Record<K, string>>;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_10_REGEX = /^\d{10}$/;
export const PINCODE_6_REGEX = /^\d{6}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const AADHAAR_REGEX = /^\d{12}$/;
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/* ─── Input Sanitizers (for strict controlled onChange) ───────────────────── */

export function sanitizeDigits(value: string, maxLength?: number): string {
  const digits = value.replace(/\D/g, "");
  return typeof maxLength === "number" ? digits.slice(0, maxLength) : digits;
}

export function sanitizePhone(value: string): string {
  return sanitizeDigits(value, 10);
}

export function sanitizePincode(value: string): string {
  return sanitizeDigits(value, 6);
}

export function sanitizeAadhaar(value: string): string {
  return sanitizeDigits(value, 12);
}

export function sanitizePan(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
}

export function sanitizeIfsc(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11);
}

export function sanitizeDecimal(value: string, maxDecimals = 2): string {
  let cleaned = value.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length > 2) {
    cleaned = `${parts[0]}.${parts.slice(1).join("")}`;
  }
  const [intPart, decPart] = cleaned.split(".");
  if (decPart !== undefined) {
    return `${intPart}.${decPart.slice(0, maxDecimals)}`;
  }
  return cleaned;
}

/* ─── Field Validators (return error string or undefined) ────────────────── */

export function validateRequired(
  value: unknown,
  label: string
): string | undefined {
  if (value === null || value === undefined) return `${label} is required.`;
  if (typeof value === "string" && value.trim() === "") return `${label} is required.`;
  return undefined;
}

export function validateMinLength(
  value: string | null | undefined,
  min: number,
  label: string,
  required = true
): string | undefined {
  const trimmed = (value || "").trim();
  if (!trimmed) return required ? `${label} is required.` : undefined;
  if (trimmed.length < min) return `${label} must be at least ${min} characters.`;
  return undefined;
}

export function validateEmail(
  value: string | null | undefined,
  required = true,
  label = "Email"
): string | undefined {
  const trimmed = (value || "").trim();
  if (!trimmed) return required ? `${label} is required.` : undefined;
  if (!EMAIL_REGEX.test(trimmed)) return `Please enter a valid ${label.toLowerCase()}.`;
  return undefined;
}

export function validatePhone(
  value: string | null | undefined,
  required = true,
  label = "Phone number"
): string | undefined {
  const digits = (value || "").replace(/\D/g, "");
  if (!digits) return required ? `${label} is required.` : undefined;
  if (!PHONE_10_REGEX.test(digits)) return `${label} must be exactly 10 digits.`;
  return undefined;
}

export function validatePincode(
  value: string | null | undefined,
  required = true
): string | undefined {
  const digits = (value || "").replace(/\D/g, "");
  if (!digits) return required ? "Pincode is required." : undefined;
  if (!PINCODE_6_REGEX.test(digits)) return "Pincode must be exactly 6 digits.";
  return undefined;
}

export function validatePan(
  value: string | null | undefined,
  required = true,
  label = "PAN number"
): string | undefined {
  const normalized = (value || "").trim().toUpperCase();
  if (!normalized) return required ? `${label} is required.` : undefined;
  if (!PAN_REGEX.test(normalized)) {
    return `${label} must be valid 10-character format (e.g. ABCDE1234F).`;
  }
  return undefined;
}

export function validateAadhaar(
  value: string | null | undefined,
  required = true,
  label = "Aadhaar number"
): string | undefined {
  const digits = (value || "").replace(/\D/g, "");
  if (!digits) return required ? `${label} is required.` : undefined;
  if (!AADHAAR_REGEX.test(digits)) return `${label} must be exactly 12 digits.`;
  return undefined;
}

export function validateIfsc(
  value: string | null | undefined,
  required = true,
  allowNA = false
): string | undefined {
  const normalized = (value || "").trim().toUpperCase();
  if (!normalized) return required ? "IFSC code is required." : undefined;
  if (allowNA && (normalized === "NA" || normalized === "N/A")) return undefined;
  if (!IFSC_REGEX.test(normalized)) {
    return "IFSC code must be 11 characters (e.g. HDFC0000123).";
  }
  return undefined;
}

export function validatePositiveNumber(
  value: string | number | null | undefined,
  required = true,
  label = "Amount"
): string | undefined {
  const raw = value === null || value === undefined ? "" : String(value).trim();
  if (!raw) return required ? `${label} is required.` : undefined;
  const num = Number(raw);
  if (Number.isNaN(num) || !Number.isFinite(num) || num <= 0) {
    return `${label} must be greater than 0.`;
  }
  return undefined;
}

export function validateNonNegativeNumber(
  value: string | number | null | undefined,
  required = false,
  label = "Amount"
): string | undefined {
  const raw = value === null || value === undefined ? "" : String(value).trim();
  if (!raw) return required ? `${label} is required.` : undefined;
  const num = Number(raw);
  if (Number.isNaN(num) || !Number.isFinite(num) || num < 0) {
    return `${label} cannot be negative.`;
  }
  return undefined;
}

export function validateNumberRange(
  value: string | number | null | undefined,
  min: number,
  max: number,
  required = false,
  label = "Value"
): string | undefined {
  const raw = value === null || value === undefined ? "" : String(value).trim();
  if (!raw) return required ? `${label} is required.` : undefined;
  const num = Number(raw);
  if (Number.isNaN(num) || !Number.isFinite(num) || num < min || num > max) {
    return `${label} must be between ${min} and ${max}.`;
  }
  return undefined;
}

export function validatePercentage(
  value: string | number | null | undefined,
  required = false,
  label = "Percentage"
): string | undefined {
  return validateNumberRange(value, 0, 100, required, label);
}

export function validateDateRange(
  startDate: string | null | undefined,
  endDate: string | null | undefined,
  startLabel = "Start date",
  endLabel = "End date"
): string | undefined {
  if (!startDate || !endDate) return undefined;
  if (endDate < startDate) {
    return `${endLabel} cannot be earlier than ${startLabel.toLowerCase()}.`;
  }
  return undefined;
}

export function validateTimeRange(
  startTime: string | null | undefined,
  endTime: string | null | undefined
): string | undefined {
  if (!startTime || !endTime) return undefined;
  if (endTime <= startTime) {
    return "End time must be after start time.";
  }
  return undefined;
}

export function validateUrl(
  value: string | null | undefined,
  required = false,
  label = "URL"
): string | undefined {
  const trimmed = (value || "").trim();
  if (!trimmed) return required ? `${label} is required.` : undefined;
  try {
    const parsed = new URL(trimmed);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return `${label} must start with http:// or https://.`;
    }
    return undefined;
  } catch {
    return `Please enter a valid ${label}.`;
  }
}

/* ─── Collection Helpers ────────────────────────────────────────────────── */

export function cleanErrors<K extends string>(errors: FieldErrors<K>): FieldErrors<K> {
  const next: FieldErrors<K> = {};
  (Object.keys(errors) as K[]).forEach((k) => {
    if (errors[k]) next[k] = errors[k];
  });
  return next;
}

export function hasErrors<K extends string>(errors: FieldErrors<K>): boolean {
  return Object.values(errors).some(Boolean);
}

export function firstError<K extends string>(errors: FieldErrors<K>): string | undefined {
  return Object.values(errors).find(Boolean) as string | undefined;
}
