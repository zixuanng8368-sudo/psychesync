// utils/formatter.ts

/**
 * Combines first, middle, and last names into a clean single string.
 */
export function formatFullName(
  firstName?: string | null,
  middleName?: string | null,
  lastName?: string | null,
): string {
  const parts = [firstName, middleName, lastName].filter(
    (name): name is string => typeof name === "string" && name.trim().length > 0
  );

  return parts.length > 0 ? parts.join(" ") : "N/A";
}

/**
 * Formats standard date strings (e.g., "2026-08-29") into readable dates (e.g., "Aug 29, 2026").
 */
export function formatDate(dateString?: string | null): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

/**
 * Formats time strings (e.g., "14:30:00+08" or "14:30") into 12-hour format (e.g., "2:30 PM").
 */
export function formatTime(timeString?: string | null): string {
  if (!timeString) return "";

  // Strip timezone offset (e.g., +08) and sub-second precision
  const cleanTime = timeString.split("+")[0].split(".")[0];
  const [hours, minutes] = cleanTime.split(":");

  if (hours === undefined || minutes === undefined) return timeString;

  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0);

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/**
 * Formats price numbers into currency strings.
 */
export function formatPrice(
  price?: number | null,
  currency = "MYR",
  locale = "en-MY"
): string {
  if (price === undefined || price === null) return "RM 0.00";

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
  }).format(price);
}

/**
 * Formats ISO timestamps into readable date and time (e.g., "Oct 25, 2026, 2:30 PM").
 */
export function formatDateTime(isoString?: string | null): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/**
 * Formats ISO timestamps into relative time (e.g. "Just now", "5m ago", "2h ago", "Yesterday", "3d ago").
 */
export function formatRelativeTime(dateString?: string | null): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return "Just now";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours}h ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) {
    return "Yesterday";
  }

  if (diffInDays < 7) {
    return `${diffInDays}d ago`;
  }

  return formatDate(dateString);
}

/**
 * Returns today's date in local YYYY-MM-DD format (preventing UTC midnight timezone shift bugs).
 */
export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
