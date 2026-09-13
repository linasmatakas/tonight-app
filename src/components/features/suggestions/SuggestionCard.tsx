import React from 'react';
import { ArrowRight, Home, Globe, MapPin } from 'lucide-react';
import { SuggestionItem, ScopeFilter, ScopeFilterEnum } from '../../../types';
import { getHomeSpaceDisplay } from '../../../utils/activity';
import { getCategoryMeta } from '../../../data/categories';
import { Badge, Button, Card } from '../../ui';

export interface SuggestionCardProps {
  suggestion: SuggestionItem;
  scope: ScopeFilter;
  isDisabled?: boolean;
  onUseSuggestion: (suggestion: SuggestionItem) => void;
}

export const SuggestionCard: React.FC<SuggestionCardProps> = ({
  suggestion,
  scope,
  isDisabled = false,
  onUseSuggestion,
}) => {
  const catMeta = getCategoryMeta(suggestion.category, scope);

  return (
    <Card variant="glass" className="flex flex-col justify-between !rounded-xl !p-3.5 hover:border-zinc-700 hover:bg-zinc-950 transition-all">
      <div>
        <div className="mb-2 flex items-center justify-between gap-1">
          <span className="flex items-center gap-1 rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-300 truncate">
            <span>{catMeta.emoji}</span>
            <span className="truncate">{catMeta.name}</span>
          </span>
          {suggestion.badge && (
            <Badge variant="violet" size="xs">
              {suggestion.badge}
            </Badge>
          )}
        </div>

        <h3 className="text-xs font-semibold text-zinc-100 line-clamp-1 sm:text-sm">
          {suggestion.title}
        </h3>
        <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">
          {suggestion.description}
        </p>

        {suggestion.venueOrPlace && (
          <div className="mt-2 flex items-center gap-1 text-[11px] text-zinc-500 truncate">
            {scope === ScopeFilterEnum.HOME || suggestion.scope === ScopeFilterEnum.HOME ? (
              <Home className="h-3 w-3 text-amber-400 shrink-0" />
            ) : scope === ScopeFilterEnum.WORLDWIDE ? (
              <Globe className="h-3 w-3 text-cyan-400 shrink-0" />
            ) : (
              <MapPin className="h-3 w-3 text-rose-400 shrink-0" />
            )}
            <span className="truncate">
              {scope === ScopeFilterEnum.HOME || suggestion.scope === ScopeFilterEnum.HOME
                ? getHomeSpaceDisplay(suggestion.venueOrPlace)
                : suggestion.venueOrPlace}
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 pt-2 border-t border-zinc-900 flex items-center justify-between">
        <span className="text-[10px] text-zinc-500 capitalize">{suggestion.vibe} vibe</span>
        <Button
          variant="outline"
          size="xs"
          onClick={() => onUseSuggestion(suggestion)}
          disabled={isDisabled}
          rightIcon={<ArrowRight className="h-3 w-3" />}
          className="!rounded-lg text-violet-300 hover:border-violet-500/40 hover:!bg-violet-600/20 hover:text-white"
        >
          Plan this
        </Button>
      </div>
    </Card>
  );
};
