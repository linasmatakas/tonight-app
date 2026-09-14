import React, { useState } from 'react';
import { Sparkles, Compass, RefreshCw, Home, Building2, Globe } from 'lucide-react';
import { useFilters } from '../../../context/FilterContext';
import { useActivities } from '../../../context/ActivitiesContext';
import { useModal } from '../../../context/ModalContext';
import { suggestionsApi } from '../../../services/api';
import { getSuggestionsForScope } from '../../../data/categories';
import { SuggestionItem, ActivityCategory, SuggestionType, SuggestionTypeEnum, ActivityVibe, ScopeFilter, ScopeFilterEnum, ALL_FILTER, AllFilter } from '../../../types';
import { Button, SegmentedControl, SelectableItem } from '../../ui';
import { SuggestionCard } from './SuggestionCard';

export const SuggestionsPanel: React.FC = () => {
  const { scope, setScope, selectedCity } = useFilters();
  const { addActivity, mySlotsUsed, maxSlots } = useActivities();
  const { triggerToast } = useModal();

  const [activeCategory] = useState<ActivityCategory | AllFilter>(ALL_FILTER);
  const [filterType, setFilterType] = useState<SuggestionType | AllFilter>(ALL_FILTER);
  const [aiSuggestions, setAiSuggestions] = useState<SuggestionItem[]>([]);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [hasAiRun, setHasAiRun] = useState<boolean>(false);

  // Generate with Gemini AI
  const handleGenerateAiSuggestions = async () => {
    setIsAiLoading(true);
    const res = await suggestionsApi.generateAiSuggestions({
      category: activeCategory === ALL_FILTER ? (scope === ScopeFilterEnum.HOME ? 'cozy' : 'movies') : activeCategory,
      city: selectedCity.city,
      scope,
      vibe: ActivityVibe.CHILL,
    });

    if (res.ok && res.data.suggestions && res.data.suggestions.length > 0) {
      setAiSuggestions(res.data.suggestions);
      const scopeLabel = scope === ScopeFilterEnum.HOME ? 'at home' : scope === ScopeFilterEnum.WORLDWIDE ? 'worldwide' : selectedCity.city;
      triggerToast('Generated fresh ideas! ✨', `Tailored for ${scopeLabel}`, 'success');
    } else {
      // Curated fallback matching current scope
      setAiSuggestions(getSuggestionsForScope(scope, activeCategory, filterType));
      triggerToast('Offline suggestions loaded', 'Online generator unavailable; showing curated picks.', 'info');
    }

    setIsAiLoading(false);
    setHasAiRun(true);
  };


  // Base list of suggestions to show: from AI or from the scope-specific curated pool
  const curatedPool = getSuggestionsForScope(scope, activeCategory, filterType);
  let listToShow = hasAiRun && aiSuggestions.length > 0 ? aiSuggestions : curatedPool;

  if (hasAiRun && aiSuggestions.length > 0) {
    if (activeCategory !== ALL_FILTER) {
      listToShow = listToShow.filter((s) => s.category === activeCategory);
    }
    if (filterType !== ALL_FILTER) {
      listToShow = listToShow.filter((s) => s.type === filterType);
    }
  }

  const handleUseSuggestion = async (sug: SuggestionItem) => {
    if (mySlotsUsed >= maxSlots) {
      triggerToast('All 3 slots full', 'You have already planned 3 activities for tonight.', 'warning');
      return;
    }

    const res = await addActivity({
      title: sug.title,
      description: sug.description,
      category: sug.category,
      venueOrPlace: sug.venueOrPlace,
      timeSlot: 'Tonight',
      vibe: sug.vibe,
      city: selectedCity.city,
      region: selectedCity.region,
    });

    if (res.success) {
      triggerToast('Added to your tonight plans! ✨', sug.title, 'success');
    } else {
      triggerToast('Could not add plan', res.error || 'Please try again.', 'error');
    }
  };

  // Scope specific labels & descriptions
  const scopeDetails = {
    home: {
      title: 'At Home Ideas & Inspiration',
      subtitle: 'Staying in tonight? Blanket forts, vinyl listening, cooking from scratch, and cozy gaming.',
      icon: <Home className="h-3.5 w-3.5 text-amber-400" />,
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    },
    city: {
      title: `${selectedCity.city} Nightlife & Spots`,
      subtitle: `Explore live gigs, indie cinema, speakeasies, and midnight ramen across ${selectedCity.city}.`,
      icon: <Building2 className="h-3.5 w-3.5 text-violet-400" />,
      badgeColor: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
    },
    worldwide: {
      title: 'Worldwide Evening Trends',
      subtitle: 'Global electronic livestreams, universal recipes, celestial watches, and online tournaments.',
      icon: <Globe className="h-3.5 w-3.5 text-cyan-400" />,
      badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    },
    region: {
      title: `${selectedCity.region} Evening Ideas`,
      subtitle: `Regional events and spots in ${selectedCity.region}.`,
      icon: <Building2 className="h-3.5 w-3.5 text-violet-400" />,
      badgeColor: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
    },
  }[scope] || {
    title: "Tonight's Ideas & Suggestions",
    subtitle: 'Explore ideas and activities for tonight.',
    icon: <Compass className="h-3.5 w-3.5 text-amber-400" />,
    badgeColor: 'bg-zinc-800 text-zinc-300 border-zinc-700',
  };

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 sm:p-5 backdrop-blur-sm">
      {/* Header & Scope Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-zinc-800">
              {scopeDetails.icon}
            </span>
            <h2 className="text-sm font-semibold text-zinc-100 sm:text-base">
              {scopeDetails.title}
            </h2>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border ${scopeDetails.badgeColor}`}>
              {scope === 'home' ? 'At Home Pool' : scope === 'worldwide' ? 'Global Pool' : `${selectedCity.city} Pool`}
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            {scopeDetails.subtitle}
          </p>
        </div>

        {/* Action buttons: AI Generator + Scope Switcher */}
        <div className="flex items-center gap-2">
          {/* Scope quick pills inside the ideas box */}
          <SegmentedControl<ScopeFilter>
            size="xs"
            value={scope}
            onChange={(val) => {
              setScope(val);
              setHasAiRun(false);
              setAiSuggestions([]);
            }}
            options={[
              {
                value: ScopeFilterEnum.HOME,
                label: 'Home',
                icon: <Home className="h-3 w-3 text-amber-400" />,
              },
              {
                value: ScopeFilterEnum.CITY,
                label: selectedCity.city,
                icon: <Building2 className="h-3 w-3" />,
              },
              {
                value: ScopeFilterEnum.WORLDWIDE,
                label: 'Global',
                icon: <Globe className="h-3 w-3" />,
              },
            ]}
          />

          <Button
            variant="outline"
            size="sm"
            disabled={isAiLoading}
            isLoading={isAiLoading}
            onClick={handleGenerateAiSuggestions}
            leftIcon={<Sparkles className="h-3.5 w-3.5 text-amber-400" />}
            className="!rounded-xl border-violet-500/30 bg-violet-600/15 text-violet-300 hover:bg-violet-600/30"
          >
            {isAiLoading ? 'Brainstorming...' : 'AI Planner (Gemini)'}
          </Button>
        </div>
      </div>

      {/* Filter Tabs: Places vs Movies vs Activities */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-800/60">
        <div className="flex items-center gap-1.5 text-xs overflow-x-auto scrollbar-none pb-0.5">
          <SelectableItem
            variant="chip"
            isSelected={filterType === ALL_FILTER}
            onClick={() => setFilterType(ALL_FILTER)}
            label={`All ${scope === ScopeFilterEnum.HOME ? 'Home Ideas' : scope === ScopeFilterEnum.WORLDWIDE ? 'Global Ideas' : 'Suggestions'}`}
            className="whitespace-nowrap"
          />
          <SelectableItem
            variant="chip"
            isSelected={filterType === SuggestionTypeEnum.MOVIE}
            onClick={() => setFilterType(SuggestionTypeEnum.MOVIE)}
            icon="🎬"
            label={scope === ScopeFilterEnum.HOME ? 'Home Cinema' : 'Movies'}
            accentColor="bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium"
            className="whitespace-nowrap"
          />
          <SelectableItem
            variant="chip"
            isSelected={filterType === SuggestionTypeEnum.PLACE}
            onClick={() => setFilterType(SuggestionTypeEnum.PLACE)}
            icon={scope === ScopeFilterEnum.HOME ? '🛋️' : '📍'}
            label={scope === ScopeFilterEnum.HOME ? 'Cozy Spots' : 'Places & Spots'}
            accentColor="bg-rose-500/20 text-rose-300 border border-rose-500/30 font-medium"
            className="whitespace-nowrap"
          />
          <SelectableItem
            variant="chip"
            isSelected={filterType === SuggestionTypeEnum.ACTIVITY}
            onClick={() => setFilterType(SuggestionTypeEnum.ACTIVITY)}
            icon="✨"
            label="Experiences"
            accentColor="bg-violet-500/20 text-violet-300 border border-violet-500/30 font-medium"
            className="whitespace-nowrap"
          />
        </div>

        {hasAiRun && (
          <button
            type="button"
            onClick={() => {
              setHasAiRun(false);
              setAiSuggestions([]);
            }}
            className="flex items-center gap-1 text-[11px] text-zinc-500 hover:text-zinc-300"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Reset to curated {scope} ideas</span>
          </button>
        )}
      </div>

      {/* Suggestion Cards Scroll / Grid */}
      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {listToShow.slice(0, 6).map((sug) => (
          <SuggestionCard
            key={sug.id}
            suggestion={sug}
            scope={scope}
            isDisabled={mySlotsUsed >= maxSlots}
            onUseSuggestion={handleUseSuggestion}
          />
        ))}
      </div>
    </div>
  );
};
