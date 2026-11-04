import React from 'react';
import { Home, Globe, MapPin, Check, Plus, Edit3 } from 'lucide-react';
import {
  SuggestionItem,
  ScopeFilter,
  ButtonVariant,
  ButtonSize,
  BadgeVariant,
  BadgeSize,
} from '#shared/types';
import { getHomeSpaceDisplay } from '#shared/utils/activity';
import { getCategoryMeta } from '#shared/data/categories';
import { Badge, Button, IconButton } from '#shared/ui';

export interface SuggestionCardProps {
  key?: React.Key;
  suggestion: SuggestionItem;
  scope: ScopeFilter;
  isHighlighted?: boolean;
  alreadyInPlan?: boolean;
  isLocking?: boolean;
  isDisabled?: boolean;
  onLockIn: (suggestion: SuggestionItem) => void;
  onCustomize?: (suggestion: SuggestionItem) => void;
  id?: string;
}

export function SuggestionCard({
  suggestion,
  scope,
  isHighlighted = false,
  alreadyInPlan = false,
  isLocking = false,
  isDisabled = false,
  onLockIn,
  onCustomize,
  id,
}: SuggestionCardProps) {
  const catMeta = getCategoryMeta(suggestion.category, scope);

  const actionCustomize = () => {
    onCustomize?.(suggestion);
  };

  const actionLockIn = () => {
    onLockIn(suggestion);
  };

  return (
    <div
      id={id}
      className={`relative flex flex-col justify-between rounded-xl p-4 transition-all duration-micro ease-decelerate ${
        isHighlighted
          ? 'bg-zinc-900/90 border-2 border-amber-400/90 shadow-lg shadow-amber-500/10 ring-1 ring-amber-400/50'
          : 'bg-zinc-950/80 border border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/50'
      }`}
    >
      <div>
        {/* Category & Badge */}
        <div className="flex items-center justify-between gap-1.5 mb-2">
          <span className="inline-flex items-center gap-1 rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-300 border border-zinc-800">
            <span>{catMeta.emoji}</span>
            <span className="truncate">{catMeta.name}</span>
          </span>

          <div className="flex items-center gap-1.5">
            {isHighlighted && (
              <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black uppercase text-black">
                Picked 🎲
              </span>
            )}
            {suggestion.badge && !isHighlighted && (
              <Badge variant={BadgeVariant.VIOLET} size={BadgeSize.XS}>
                {suggestion.badge}
              </Badge>
            )}
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="text-sm font-bold text-zinc-100 tracking-tight line-clamp-1">
          {suggestion.title}
        </h3>
        <p className="mt-1 text-xs text-zinc-400 leading-relaxed line-clamp-2">
          {suggestion.description}
        </p>

        {/* Venue or Location */}
        {suggestion.venueOrPlace && (
          <div className="mt-2.5 flex items-center gap-1 text-[11px] text-zinc-400 truncate">
            {scope === ScopeFilter.HOME || suggestion.scope === ScopeFilter.HOME ? (
              <Home className="h-3 w-3 text-amber-400 shrink-0" />
            ) : scope === ScopeFilter.WORLDWIDE ? (
              <Globe className="h-3 w-3 text-cyan-400 shrink-0" />
            ) : (
              <MapPin className="h-3 w-3 text-rose-400 shrink-0" />
            )}
            <span className="truncate">
              {scope === ScopeFilter.HOME || suggestion.scope === ScopeFilter.HOME
                ? getHomeSpaceDisplay(suggestion.venueOrPlace)
                : suggestion.venueOrPlace}
            </span>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-4 pt-3 border-t border-zinc-850/80 flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">
          {suggestion.vibe}
        </span>

        <div className="flex items-center gap-1.5">
          {alreadyInPlan ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              In Itinerary
            </span>
          ) : (
            <>
              {onCustomize && (
                <IconButton
                  icon={<Edit3 className="h-3.5 w-3.5" />}
                  aria-label="Customize notes or time before adding"
                  title="Customize notes or time before adding"
                  variant={ButtonVariant.GHOST}
                  size={ButtonSize.XS}
                  disabled={isLocking || isDisabled}
                  onClick={actionCustomize}
                  className="text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800"
                />
              )}

              <Button
                variant={ButtonVariant.SECONDARY}
                size={ButtonSize.XS}
                disabled={isLocking || isDisabled}
                isLoading={isLocking}
                leftIcon={<Plus className="h-3.5 w-3.5 shrink-0" />}
                onClick={actionLockIn}
                className="!bg-white !text-black hover:!bg-zinc-200 border-none font-bold tracking-tight !rounded-lg !px-2.5 !py-1"
              >
                Lock In
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
