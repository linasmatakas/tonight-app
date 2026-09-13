import React, { useState } from 'react';
import { Sparkles, MapPin, ArrowRight, Compass, RefreshCw, Home, Building2, Globe } from 'lucide-react';
import { useFilters } from '../../../context/FilterContext';
import { useActivities } from '../../../context/ActivitiesContext';
import { useModal } from '../../../context/ModalContext';
import { suggestionsApi } from '../../../services/api';
import { getSuggestionsForScope, getCategoryMeta } from '../../../data/categories';
import { SuggestionItem, ActivityCategory, SuggestionType, ActivityVibe, ScopeFilter, getHomeSpaceDisplay } from '../../../types';
import { Button, Badge, SegmentedControl, SelectableItem } from '../../ui';

export const SuggestionsPanel: React.FC = () => {
  const { scope, setScope, selectedCity } = useFilters();
  const { addActivity, mySlotsUsed, maxSlots } = useActivities();
  const { triggerToast } = useModal();

  const [activeCategory] = useState<ActivityCategory | 'all'>('all');
  const [filterType, setFilterType] = useState<SuggestionType | 'all'>('all');
  const [aiSuggestions, setAiSuggestions] = useState<SuggestionItem[]>([]);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [hasAiRun, setHasAiRun] = useState<boolean>(false);

  // Generate with Gemini AI
  const handleGenerateAiSuggestions = async () => {
    setIsAiLoading(true);
    try {
      const data = await suggestionsApi.generateAiSuggestions({
        category: activeCategory === 'all' ? (scope === ScopeFilter.HOME ? 'cozy' : 'movies') : activeCategory,
        city: selectedCity.city,
        scope,
        vibe: ActivityVibe.CHILL,
      });

      if (data.suggestions && data.suggestions.length > 0) {
        setAiSuggestions(data.suggestions);
        const scopeLabel = scope === 'home' ? 'at home' : scope === 'worldwide' ? 'worldwide' : selectedCity.city;
        triggerToast('Generated fresh ideas! ✨', `Tailored for ${scopeLabel}`);
      } else {
        // Curated fallback matching current scope
        setAiSuggestions(getSuggestionsForScope(scope, activeCategory, filterType));
      }
    } catch (e) {
      console.error('AI generation error:', e);
      setAiSuggestions(getSuggestionsForScope(scope, activeCategory, filterType));
    } finally {
      setIsAiLoading(false);
      setHasAiRun(true);
    }
  };


  // Base list of suggestions to show: from AI or from the scope-specific curated pool
  const curatedPool = getSuggestionsForScope(scope, activeCategory, filterType);
  let listToShow = hasAiRun && aiSuggestions.length > 0 ? aiSuggestions : curatedPool;

  if (hasAiRun && aiSuggestions.length > 0) {
    if (activeCategory !== 'all') {
      listToShow = listToShow.filter((s) => s.category === activeCategory);
    }
    if (filterType !== 'all') {
      listToShow = listToShow.filter((s) => s.type === filterType);
    }
  }

  const handleUseSuggestion = async (sug: SuggestionItem) => {
    if (mySlotsUsed >= maxSlots) {
      triggerToast('All 3 slots full', 'You have already planned 3 activities for tonight.');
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
      triggerToast('Added to your tonight plans! ✨', sug.title);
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
          <SegmentedControl<'home' | 'city' | 'worldwide'>
            size="xs"
            value={scope}
            onChange={(val) => {
              setScope(val);
              setHasAiRun(false);
              setAiSuggestions([]);
            }}
            options={[
              {
                value: 'home',
                label: 'Home',
                icon: <Home className="h-3 w-3 text-amber-400" />,
              },
              {
                value: 'city',
                label: selectedCity.city,
                icon: <Building2 className="h-3 w-3" />,
              },
              {
                value: 'worldwide',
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
            isSelected={filterType === 'all'}
            onClick={() => setFilterType('all')}
            label={`All ${scope === 'home' ? 'Home Ideas' : scope === 'worldwide' ? 'Global Ideas' : 'Suggestions'}`}
            className="whitespace-nowrap"
          />
          <SelectableItem
            variant="chip"
            isSelected={filterType === 'movie'}
            onClick={() => setFilterType('movie')}
            icon="🎬"
            label={scope === 'home' ? 'Home Cinema' : 'Movies'}
            accentColor="bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium"
            className="whitespace-nowrap"
          />
          <SelectableItem
            variant="chip"
            isSelected={filterType === 'place'}
            onClick={() => setFilterType('place')}
            icon={scope === 'home' ? '🛋️' : '📍'}
            label={scope === 'home' ? 'Cozy Spots' : 'Places & Spots'}
            accentColor="bg-rose-500/20 text-rose-300 border border-rose-500/30 font-medium"
            className="whitespace-nowrap"
          />
          <SelectableItem
            variant="chip"
            isSelected={filterType === 'activity'}
            onClick={() => setFilterType('activity')}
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
        {listToShow.slice(0, 6).map((sug) => {
          const catMeta = getCategoryMeta(sug.category, scope);
          return (
            <div
              key={sug.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 transition hover:border-zinc-700 hover:bg-zinc-950"
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1 rounded bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-300 truncate">
                    <span>{catMeta.emoji}</span>
                    <span className="truncate">{catMeta.name}</span>
                  </span>
                  {sug.badge && (
                    <Badge variant="violet" size="xs">
                      {sug.badge}
                    </Badge>
                  )}
                </div>

                <h3 className="text-xs font-semibold text-zinc-100 line-clamp-1 sm:text-sm">
                  {sug.title}
                </h3>
                <p className="mt-1 text-[11px] text-zinc-400 line-clamp-2">
                  {sug.description}
                </p>

                {sug.venueOrPlace && (
                  <div className="mt-2 flex items-center gap-1 text-[11px] text-zinc-500 truncate">
                    {scope === 'home' || sug.scope === 'home' ? (
                      <Home className="h-3 w-3 text-amber-400 shrink-0" />
                    ) : scope === 'worldwide' ? (
                      <Globe className="h-3 w-3 text-cyan-400 shrink-0" />
                    ) : (
                      <MapPin className="h-3 w-3 text-rose-400 shrink-0" />
                    )}
                    <span className="truncate">
                      {scope === 'home' || sug.scope === 'home'
                        ? getHomeSpaceDisplay(sug.venueOrPlace)
                        : sug.venueOrPlace}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2 border-t border-zinc-900 flex items-center justify-between">
                <span className="text-[10px] text-zinc-500 capitalize">{sug.vibe} vibe</span>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => handleUseSuggestion(sug)}
                  disabled={mySlotsUsed >= maxSlots}
                  rightIcon={<ArrowRight className="h-3 w-3" />}
                  className="!rounded-lg text-violet-300 hover:border-violet-500/40 hover:!bg-violet-600/20 hover:text-white"
                >
                  Plan this
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
