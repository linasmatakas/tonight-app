import React, { useState, useMemo } from 'react';
import { Sparkles, MapPin, Clock, Plus } from 'lucide-react';
import { useFilters, useActivities, usePlanMatching, useFormFieldValue } from '#shared/hooks';
import { PlanScope, ButtonVariant, ButtonSize, type FormFieldStore } from '#shared/types';
import { Button } from '#shared/ui';

export interface MatchingPlanNoticeProps {
  titleStore: FormFieldStore<string>;
  venueStore: FormFieldStore<string | undefined>;
  scope: PlanScope;
  disabled?: boolean;
  onAdoptingChange?: (adopting: boolean) => void;
  onAdoptSuccess: () => void;
  onError: (message?: string) => void;
}

export function MatchingPlanNotice({
  titleStore,
  venueStore,
  scope,
  disabled = false,
  onAdoptingChange,
  onAdoptSuccess,
  onError,
}: MatchingPlanNoticeProps): React.ReactElement | undefined {
  const title = useFormFieldValue(titleStore);
  const venueOrPlace = useFormFieldValue(venueStore);
  const { selectedCity } = useFilters();
  const { adoptIdea, activities, myTonightActivities } = useActivities();

  const [isAdopting, setIsAdopting] = useState(false);
  const [dismissedMatchId, setDismissedMatchId] = useState<number | undefined>(undefined);

  const excludedTonightIds = useMemo(
    () => myTonightActivities.map((m) => m.id),
    [myTonightActivities]
  );

  const { matchingPlan } = usePlanMatching({
    title,
    venueOrPlace,
    scope,
    city: selectedCity.city,
    activities,
    excludeActivityIds: excludedTonightIds,
  });

  if (!matchingPlan) {
    return undefined;
  }

  const isDismissed = dismissedMatchId === matchingPlan.id;
  const isActionDisabled = disabled || isAdopting;

  const actionDismiss = () => {
    setDismissedMatchId(matchingPlan.id);
  };

  const actionRestore = () => {
    setDismissedMatchId(undefined);
  };

  const actionAdoptPlan = async () => {
    if (isActionDisabled) {
      return;
    }
    onError(undefined);
    setIsAdopting(true);
    onAdoptingChange?.(true);
    const res = await adoptIdea(matchingPlan);
    setIsAdopting(false);
    onAdoptingChange?.(false);

    if (res.success) {
      onAdoptSuccess();
    } else {
      onError(res.error || 'Failed to join plan');
    }
  };

  if (isDismissed) {
    return (
      <div className="flex items-center justify-between text-[11px] text-zinc-400 bg-zinc-900/60 border border-zinc-800/80 rounded-lg px-2.5 py-1.5 mt-1.5">
        <span className="truncate mr-2">
          Similar plan found: <strong className="text-zinc-300">"{matchingPlan.title}"</strong>
        </span>
        <Button
          type="button"
          variant={ButtonVariant.GHOST}
          size={ButtonSize.XS}
          disabled={isActionDisabled}
          onClick={actionRestore}
          className="!text-amber-400 hover:!text-amber-300 font-medium underline shrink-0 !p-0 !h-auto"
        >
          Show suggestion
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-500/50 bg-gradient-to-br from-amber-950/40 via-zinc-900 to-zinc-950 p-3.5 text-xs shadow-xl ring-1 ring-amber-500/30 space-y-2.5 mt-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-amber-300 font-semibold text-xs sm:text-sm">
          <Sparkles className="h-4 w-4 text-amber-400 shrink-0 animate-pulse" />
          <span>Similar plan already happening tonight!</span>
        </div>
        <Button
          type="button"
          variant={ButtonVariant.GHOST}
          size={ButtonSize.XS}
          disabled={isActionDisabled}
          onClick={actionDismiss}
          className="!text-[11px] text-zinc-400 hover:text-zinc-200 underline decoration-zinc-600 !p-0 !h-auto"
          title="Dismiss suggestion for now"
        >
          Dismiss
        </Button>
      </div>

      <div className="rounded-lg bg-black/50 border border-amber-500/25 p-2.5">
        <div className="font-semibold text-zinc-100 text-xs sm:text-sm">{matchingPlan.title}</div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-400">
          {matchingPlan.venueOrPlace && (
            <span className="text-amber-300 flex items-center gap-1 font-medium">
              <MapPin className="h-3 w-3 text-rose-400" />
              {matchingPlan.venueOrPlace}
            </span>
          )}
          {matchingPlan.timeSlot ? (
            <span className="flex items-center gap-1 text-zinc-300">
              <Clock className="h-3 w-3 text-zinc-400" />
              {matchingPlan.timeSlot}
            </span>
          ) : (
            <span className="text-zinc-500">Anytime</span>
          )}
          <span className="text-violet-300 font-medium">
            🔥 {matchingPlan.plusOnesCount} {matchingPlan.plusOnesCount === 1 ? 'person' : 'people'} doing this
          </span>
        </div>
      </div>

      <p className="text-[11px] text-zinc-300 leading-relaxed">
        {matchingPlan.scope === PlanScope.HOME || !matchingPlan.city ? (
          <>Someone staying in tonight already proposed this idea! </>
        ) : (
          <>
            Someone in <strong className="text-zinc-200">{matchingPlan.city}</strong> already proposed this idea!{' '}
          </>
        )}
        You can <strong className="text-amber-300">+1 join their plan</strong> or continue creating your own separate one:
      </p>

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <Button
          type="button"
          variant={ButtonVariant.PRIMARY}
          size={ButtonSize.XS}
          disabled={isActionDisabled}
          isLoading={isAdopting}
          onClick={actionAdoptPlan}
          className="!bg-amber-400 hover:!bg-amber-300 !text-zinc-950 font-bold shadow-md shadow-amber-950/40"
          leftIcon={<Plus className="h-3.5 w-3.5 stroke-[2.5]" />}
        >
          +1 Join This Plan ({matchingPlan.plusOnesCount + 1})
        </Button>

        <Button
          type="button"
          variant={ButtonVariant.SECONDARY}
          size={ButtonSize.XS}
          disabled={isActionDisabled}
          onClick={actionDismiss}
          className="!border-zinc-700/80 !bg-zinc-800/80 hover:!bg-zinc-700 text-zinc-200 font-medium"
        >
          Make as New Separate Plan
        </Button>
      </div>
    </div>
  );
}
