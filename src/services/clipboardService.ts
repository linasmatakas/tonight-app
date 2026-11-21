export enum ClipboardErrorReason {
  UNAVAILABLE = 'unavailable',
  DENIED = 'denied',
}

export type ClipboardCopyResult =
  | { ok: true }
  | { ok: false; reason: ClipboardErrorReason };

/**
 * Copies plain text to the browser clipboard and returns an explicit Result
 * so UI callers never interact with `navigator.clipboard` directly.
 */
export async function copyTextToClipboard(
  text: string
): Promise<ClipboardCopyResult> {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.clipboard?.writeText !== 'function'
  ) {
    return { ok: false, reason: ClipboardErrorReason.UNAVAILABLE };
  }

  try {
    await navigator.clipboard.writeText(text);
    return { ok: true };
  } catch {
    return { ok: false, reason: ClipboardErrorReason.DENIED };
  }
}
