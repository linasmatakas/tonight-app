import { FeedSortOrder } from '#shared/types';
import { StoredActivity } from '../types';
import { getTimeSlotSortOrder } from './timeSlot';

export interface ActivityCursorKey {
  sort: FeedSortOrder;
  id: number;
  plusOnesCount: number;
  createdAtMs: number;
  timeSlotOrder: number;
}

export type CursorDecodeResult = { ok: true; data: ActivityCursorKey } | { ok: false; error: string };

const VALID_SORT_ORDERS = new Set<string>(Object.values(FeedSortOrder));

function toSortTuple(act: StoredActivity, sort: FeedSortOrder): ActivityCursorKey {
  return {
    sort,
    id: act.id,
    plusOnesCount: act.plusOnesCount,
    createdAtMs: new Date(act.createdAt).getTime(),
    timeSlotOrder: getTimeSlotSortOrder(act.timeSlot),
  };
}

function compareTuples(a: ActivityCursorKey, b: ActivityCursorKey, sort: FeedSortOrder): number {
  if (sort === FeedSortOrder.TIME_SLOT) {
    if (a.timeSlotOrder !== b.timeSlotOrder) {
      return a.timeSlotOrder - b.timeSlotOrder;
    }
    if (a.plusOnesCount !== b.plusOnesCount) {
      return b.plusOnesCount - a.plusOnesCount;
    }
    if (a.createdAtMs !== b.createdAtMs) {
      return b.createdAtMs - a.createdAtMs;
    }
    return b.id - a.id;
  }

  if (sort === FeedSortOrder.TRENDING) {
    if (a.plusOnesCount !== b.plusOnesCount) {
      return b.plusOnesCount - a.plusOnesCount;
    }
    if (a.createdAtMs !== b.createdAtMs) {
      return b.createdAtMs - a.createdAtMs;
    }
    return b.id - a.id;
  }

  // FeedSortOrder.NEWEST
  if (a.createdAtMs !== b.createdAtMs) {
    return b.createdAtMs - a.createdAtMs;
  }
  return b.id - a.id;
}

/**
 * Deterministic total ordering for feed activities with a strict unique `id` tiebreaker
 * so keyset pagination never skips or duplicates items across waves.
 */
export function compareActivitiesBySort(a: StoredActivity, b: StoredActivity, sort: FeedSortOrder): number {
  return compareTuples(toSortTuple(a, sort), toSortTuple(b, sort), sort);
}

/**
 * Encodes an activity's sort key tuple into an opaque base64url cursor token.
 */
export function encodeActivityCursor(act: StoredActivity, sort: FeedSortOrder): string {
  const payload = toSortTuple(act, sort);
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

/**
 * Decodes and validates an opaque base64url cursor token against the active sort order.
 */
export function decodeActivityCursor(raw: string, expectedSort: FeedSortOrder): CursorDecodeResult {
  try {
    const decoded = Buffer.from(raw, 'base64url').toString('utf8');
    const parsed: unknown = JSON.parse(decoded);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid pagination cursor' };
    }

    const record = parsed as Record<string, unknown>;
    const sort = record.sort;
    const id = record.id;
    const plusOnesCount = record.plusOnesCount;
    const createdAtMs = record.createdAtMs;
    const timeSlotOrder = record.timeSlotOrder;

    if (
      typeof sort !== 'string' ||
      !VALID_SORT_ORDERS.has(sort) ||
      typeof id !== 'number' ||
      !Number.isFinite(id) ||
      typeof plusOnesCount !== 'number' ||
      !Number.isFinite(plusOnesCount) ||
      typeof createdAtMs !== 'number' ||
      !Number.isFinite(createdAtMs) ||
      typeof timeSlotOrder !== 'number' ||
      !Number.isFinite(timeSlotOrder)
    ) {
      return { ok: false, error: 'Malformed pagination cursor' };
    }

    if (sort !== expectedSort) {
      return { ok: false, error: 'Pagination cursor does not match active sort order' };
    }

    return {
      ok: true,
      data: {
        sort: sort as FeedSortOrder,
        id,
        plusOnesCount,
        createdAtMs,
        timeSlotOrder,
      },
    };
  } catch {
    return { ok: false, error: 'Invalid pagination cursor' };
  }
}

/**
 * Returns true if `act` appears strictly after `cursor` in the deterministic sort order.
 */
export function isActivityAfterCursor(act: StoredActivity, cursor: ActivityCursorKey): boolean {
  return compareTuples(toSortTuple(act, cursor.sort), cursor, cursor.sort) > 0;
}
