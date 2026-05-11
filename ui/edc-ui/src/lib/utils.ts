/**
 * Format a timestamp (in milliseconds or seconds) to a human-readable date string
 */
export function formatDate(timestamp: number): string {
  // Check if timestamp is in seconds (Unix timestamp) or milliseconds
  // If timestamp is less than 10^10, it's likely in seconds
  const timestampMs = timestamp < 1e10 ? timestamp * 1000 : timestamp;

  return new Date(timestampMs).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Format a number as a compact string (e.g., 1.2K, 5.3M)
 */
export function formatNumber(num: number): string {
  if (num < 1000) return num.toString();

  const units = ["", "K", "M", "B"];
  let unitIndex = 0;
  let value = num;

  while (value >= 1000 && unitIndex < units.length - 1) {
    value /= 1000;
    unitIndex++;
  }

  return `${value.toFixed(1)}${units[unitIndex]}`;
}

/**
 * Truncate text to a maximum length with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
}

/**
 * Generate a random ID string
 */
export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}
