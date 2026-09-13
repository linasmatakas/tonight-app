/**
 * Relative time formatting utilities.
 */

/**
 * Formats an ISO date string or timestamp into a compact, human-readable relative time string.
 * Examples: 'just now', '5m ago', '2h ago', 'yesterday', 'tonight'
 */
export function formatTimeAgo(dateInput?: string | number | Date | null): string {
  if (!dateInput) return 'tonight';

  try {
    const timestamp = typeof dateInput === 'number'
      ? dateInput
      : new Date(dateInput).getTime();

    if (isNaN(timestamp)) {
      return 'tonight';
    }

    const diffMs = Date.now() - timestamp;
    if (diffMs < 0) {
      return 'just now';
    }

    const mins = Math.floor(diffMs / (1000 * 60));
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;

    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    if (days === 1) return 'yesterday';
    if (days < 7) return `${days}d ago`;

    return 'recently';
  } catch {
    return 'tonight';
  }
}
