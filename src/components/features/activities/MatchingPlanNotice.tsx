import React from 'react';
import { Sparkles, MapPin, Clock, Plus } from 'lucide-react';
import { Activity, ButtonVariant, ButtonSize } from '#shared/types';
import { Button } from '#shared/ui';

export interface MatchingPlanNoticeProps {
  matchingPlan: Activity;
  isDismissed: boolean;
  onDismiss: () => void;
  onRestore: () => void;
  onAdoptPlan: (plan: Activity) => Promise<void>;
  isAdopting?: boolean;
}

export function MatchingPlanNotice({
  matchingPlan,
  isDismissed,
  onDismiss,
  onRestore,
  onAdoptPlan,
  isAdopting = false,
}: MatchingPlanNoticeProps) {
  const actionRestore = onRestore;
  const actionDismiss = onDismiss;

  const actionAdoptPlan = () => {
    onAdoptPlan(matchingPlan);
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
          onClick={actionRestore}
          className="!text-amber-400 hover:!text-amber-300 font-medium underline shrink-0 !p-0 !h-auto"
        >
          Show suggestion
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-500/50 bg-gradient-to-br from-amber-950/40 via-zinc-900 to-zinc-950 p-3.5 text-xs shadow-xl ring-1 ring-amber-500/30 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-amber-300 font-semibold text-xs sm:text-sm">
          <Sparkles className="h-4 w-4 text-amber-400 shrink-0 animate-pulse" />
          <span>Similar plan already happening tonight!</span>
        </div>
        <Button
          type="button"
          variant={ButtonVariant.GHOST}
          size={ButtonSize.XS}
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
        Someone in <strong className="text-zinc-200">{matchingPlan.city}</strong> already proposed this idea! You can <strong className="text-amber-300">+1 join their plan</strong> or continue creating your own separate one:
      </p>

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        <Button
          type="button"
          variant={ButtonVariant.PRIMARY}
          size={ButtonSize.XS}
          disabled={isAdopting}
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
          disabled={isAdopting}
          onClick={actionDismiss}
          className="!border-zinc-700/80 !bg-zinc-800/80 hover:!bg-zinc-700 text-zinc-200 font-medium"
        >
          Make as New Separate Plan
        </Button>
      </div>
    </div>
  );
}
