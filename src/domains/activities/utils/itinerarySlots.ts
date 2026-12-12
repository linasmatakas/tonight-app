import type { Activity, GetMyTonightActivitiesResponse } from '#shared/types';

export const MAX_TONIGHT_SLOTS = 3;

const TONIGHT_SLOTS = [1, 2, 3] as const;

export interface TonightItineraryLookup {
  ids: ReadonlySet<number>;
}

/**
 * Resolves the target tonight slot (1–3): keeps `preferredSlot` when it is still
 * open, otherwise selects the first available slot, or returns `undefined` when full.
 */
export function findAvailableTonightSlot(activities: readonly Activity[], preferredSlot?: number): number | undefined {
  if (activities.length >= MAX_TONIGHT_SLOTS) {
    return undefined;
  }
  const usedSlots = new Set(activities.map((item) => item.slot));
  if (
    preferredSlot !== undefined &&
    preferredSlot >= 1 &&
    preferredSlot <= MAX_TONIGHT_SLOTS &&
    !usedSlots.has(preferredSlot)
  ) {
    return preferredSlot;
  }
  return TONIGHT_SLOTS.find((slot) => !usedSlots.has(slot));
}

export function upsertActivityInItinerary(
  prev: GetMyTonightActivitiesResponse | undefined,
  activity: Activity,
): GetMyTonightActivitiesResponse {
  const others = (prev?.activities ?? []).filter((item) => item.id !== activity.id);
  const usedSlots = new Set(others.map((item) => item.slot));
  const slot = activity.slot ?? TONIGHT_SLOTS.find((s) => !usedSlots.has(s));
  const next = [...others, { ...activity, slot }].sort(
    (a, b) => (a.slot ?? MAX_TONIGHT_SLOTS) - (b.slot ?? MAX_TONIGHT_SLOTS),
  );
  return { activities: next };
}

export function removeActivityFromItinerary(
  prev: GetMyTonightActivitiesResponse | undefined,
  activityId: number,
): GetMyTonightActivitiesResponse {
  return {
    activities: (prev?.activities ?? []).filter((item) => item.id !== activityId),
  };
}

export function swapItinerarySlots(
  prev: GetMyTonightActivitiesResponse | undefined,
  fromSlot: number,
  toSlot: number,
): GetMyTonightActivitiesResponse {
  const activities = (prev?.activities ?? [])
    .map((item) => {
      if (item.slot === fromSlot) {
        return { ...item, slot: toSlot };
      }
      if (item.slot === toSlot) {
        return { ...item, slot: fromSlot };
      }
      return item;
    })
    .sort((a, b) => (a.slot ?? MAX_TONIGHT_SLOTS) - (b.slot ?? MAX_TONIGHT_SLOTS));
  return { activities };
}

export function buildTonightItineraryLookup(activities: readonly Activity[]): TonightItineraryLookup {
  const ids = new Set<number>();
  for (const activity of activities) {
    ids.add(activity.id);
  }
  return { ids };
}

export function isActivityInTonightItinerary(activity: Activity, lookup: TonightItineraryLookup): boolean {
  if (activity.isExpired) {
    return false;
  }
  return Boolean(activity.hasPlusOned) || lookup.ids.has(activity.id);
}
