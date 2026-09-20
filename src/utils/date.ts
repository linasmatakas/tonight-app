/**
 * Pure date string parsing and formatting utilities.
 */

/**
 * Safely parses a "YYYY-MM-DD" plain date string or ISO timestamp into a local Date object.
 * When given "YYYY-MM-DD", it constructs the Date using local year, month, and day at noon
 * to prevent boundary rollover across any timezone.
 *
 * Overloads:
 * - stringToDate(dateStr, true): Tells TypeScript that dateStr is a trusted/guaranteed date string, returning Date.
 * - stringToDate(dateStr, false): Returns Date | undefined if missing or invalid format.
 */
export function stringToDate(dateStr: string, trusted: true): Date;
export function stringToDate(dateStr?: string | null, trusted?: boolean): Date | undefined;
export function stringToDate(dateStr?: string | null, _trusted = false): Date | undefined {
  if (!dateStr || typeof dateStr !== 'string') {
    return undefined;
  }
  const trimmed = dateStr.trim();
  if (!trimmed) {
    return undefined;
  }

  // Format: YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const [year, month, day] = trimmed.split('-').map(Number);
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      return undefined;
    }
    const d = new Date(year, month - 1, day, 12, 0, 0);
    return isNaN(d.getTime()) ? undefined : d;
  }

  // Attempt standard ISO or Date-parseable string
  const parsed = new Date(trimmed);
  return isNaN(parsed.getTime()) ? undefined : parsed;
}

/**
 * Converts a Date object to a standardized "YYYY-MM-DD" calendar date string in local time.
 */
export const dateToString = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
