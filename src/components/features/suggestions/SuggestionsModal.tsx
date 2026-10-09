import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Sparkles,
  Shuffle,
  Home,
  Building2,
  Globe,
  RefreshCw,
} from 'lucide-react';
import { useModal, useToast, useFilters, useActivities, useAuth } from '../../../hooks';
import {
  ModalType,
  AuthPromptReason,
  ScopeFilter,
  PlanScope,
  SuggestionItem,
  ModalMaxWidth,
  ActivityVibe,
  HomeCategory,
  CityCategory,
  SelectableItemVariant,
  ButtonVariant,
  ButtonSize,
  SuggestionsModalPayload,
  BaseModalProps,
  ToastVariant,
  SegmentedControlSize,
} from '../../../types';
import { getSuggestionsForScope } from '../../../data/categories';
import { suggestionsApi } from '../../../services/api';
import {
  Modal,
  Button,
  IconButton,
  SegmentedControl,
  SelectableGroup,
} from '../../ui';
import { SuggestionCard } from './SuggestionCard';

enum DecisiveMood {
  ALL = 'all',
  COZY = 'cozy',
  FOOD_DRINK = 'food_drink',
  CINEMA_SHOWS = 'cinema_shows',
  NIGHTLIFE = 'nightlife',
}

export type SuggestionsModalProps = BaseModalProps<SuggestionsModalPayload>;

export function SuggestionsModal({
  isOpen,
  onClose,
  payload,
  onExitComplete,
}: SuggestionsModalProps) {
  const { openModal } = useModal();
  const { triggerToast } = useToast();
  const { scope: globalScope, selectedCity } = useFilters();
  const { addActivity, mySlotsUsed, maxSlots, myTonightActivities } = useActivities();
  const { user } = useAuth();

  // Modal state is fully isolated and does not alter globalScope
  const [modalScope, setModalScope] = useState<ScopeFilter>(
    payload?.initialScope || globalScope || ScopeFilter.CITY
  );
  const [selectedMood, setSelectedMood] = useState<DecisiveMood>(DecisiveMood.ALL);
  const [aiSuggestions, setAiSuggestions] = useState<SuggestionItem[]>([]);
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const [hasAiRun, setHasAiRun] = useState<boolean>(false);
  const [highlightedId, setHighlightedId] = useState<string>();
  const [isLockingId, setIsLockingId] = useState<string>();

  // Sync initial scope from current filter when modal opens
  useEffect(() => {
    if (isOpen) {
      setModalScope(payload?.initialScope || globalScope || ScopeFilter.CITY);
      setHighlightedId(undefined);
    }
  }, [isOpen, payload?.initialScope, globalScope]);

  // Retrieve curated pool for modalScope
  const curatedPool = useMemo(() => {
    return getSuggestionsForScope(modalScope);
  }, [modalScope]);

  // Combine AI + curated list, then apply mood filter
  const filteredSuggestions = useMemo(() => {
    const rawList = hasAiRun && aiSuggestions.length > 0 ? aiSuggestions : curatedPool;

    if (selectedMood === DecisiveMood.ALL) {
      return rawList;
    }

    return rawList.filter((item) => {
      const cat = (item.category || '').toLowerCase();
      const vibe = (item.vibe || '').toLowerCase();
      const type = (item.type || '').toLowerCase();

      switch (selectedMood) {
        case DecisiveMood.COZY:
          return (
            vibe.includes('cozy') ||
            vibe.includes('chill') ||
            cat.includes('relax') ||
            cat.includes('cozy') ||
            cat.includes('creative') ||
            type.includes('movie')
          );
        case DecisiveMood.FOOD_DRINK:
          return (
            cat.includes('dining') ||
            cat.includes('cooking') ||
            cat.includes('drinks') ||
            cat.includes('food')
          );
        case DecisiveMood.CINEMA_SHOWS:
          return (
            type.includes('movie') ||
            cat.includes('movie') ||
            cat.includes('music') ||
            cat.includes('art') ||
            cat.includes('cinema')
          );
        case DecisiveMood.NIGHTLIFE:
          return (
            vibe.includes('social') ||
            vibe.includes('party') ||
            vibe.includes('high-energy') ||
            cat.includes('party') ||
            cat.includes('nightlife') ||
            cat.includes('drinks')
          );
        default:
          return true;
      }
    });
  }, [hasAiRun, aiSuggestions, curatedPool, selectedMood]);

  // Gemini AI brainstorm with typed enums
  const actionGenerateAi = async () => {
    setIsAiLoading(true);
    setHighlightedId(undefined);
    try {
      const res = await suggestionsApi.generateAiSuggestions({
        category: selectedMood === DecisiveMood.COZY ? HomeCategory.COZY : CityCategory.MOVIES,
        city: selectedCity.city,
        scope: modalScope,
        vibe: selectedMood === DecisiveMood.NIGHTLIFE ? ActivityVibe.ENERGETIC : ActivityVibe.CHILL,
      });

      if (res.ok && res.data.suggestions && res.data.suggestions.length > 0) {
        setAiSuggestions(res.data.suggestions);
        setHasAiRun(true);
        triggerToast('AI brainstorm complete ✨', 'Loaded fresh bespoke tonite ideas', ToastVariant.SUCCESS);
      } else {
        setAiSuggestions(curatedPool);
        setHasAiRun(true);
        triggerToast('Curated picks refreshed', 'Showing tonite inspiration pool', ToastVariant.INFO);
      }
    } catch {
      setAiSuggestions(curatedPool);
      setHasAiRun(true);
    } finally {
      setIsAiLoading(false);
    }
  };

  // "Pick For Me" surprise move
  const actionPickForMe = useCallback(() => {
    if (filteredSuggestions.length === 0) {
      return;
    }
    const randomIndex = Math.floor(Math.random() * filteredSuggestions.length);
    const chosen = filteredSuggestions[randomIndex];
    setHighlightedId(chosen.id);

    const cardEl = document.getElementById(`suggestion-card-${chosen.id}`);
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    triggerToast('Surprise pick! 🎲', `"${chosen.title}" selected`, ToastVariant.INFO);
  }, [filteredSuggestions, triggerToast]);

  // 1-Click decisive lock into itinerary
  const actionLockIn = async (item: SuggestionItem) => {
    if (user?.isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      return;
    }

    if (mySlotsUsed >= maxSlots) {
      triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
      return;
    }

    setIsLockingId(item.id);
    const res = await addActivity({
      title: item.title,
      description: item.description,
      category: item.category,
      scope: modalScope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY,
      venueOrPlace: item.venueOrPlace,
      timeSlot: 'Tonight',
      vibe: item.vibe,
      city: selectedCity.city,
      region: selectedCity.region,
    });

    setIsLockingId(undefined);

    if (res.success) {
      triggerToast('Locked in for tonite! 🌙', `"${item.title}" added to your 3 slots`, ToastVariant.SUCCESS);
      onClose();
    } else {
      triggerToast('Could not add plan', res.error || 'Please try again.', ToastVariant.ERROR);
    }
  };

  // Customize & Add
  const actionCustomize = (item: SuggestionItem) => {
    if (user?.isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      return;
    }

    openModal(ModalType.ADD_ACTIVITY, {
      title: item.title,
      category: item.category,
      venueOrPlace: item.venueOrPlace,
      scope: modalScope,
    });
  };

  const actionChangeScope = (newScope: ScopeFilter) => {
    setModalScope(newScope);
    setHasAiRun(false);
    setHighlightedId(undefined);
  };

  const actionSelectMood = (moodId: DecisiveMood) => {
    setSelectedMood(moodId);
    setHighlightedId(undefined);
  };

  const actionResetAi = () => {
    setHasAiRun(false);
    setAiSuggestions([]);
    setHighlightedId(undefined);
  };

  const actionViewAllMoves = () => {
    setSelectedMood(DecisiveMood.ALL);
  };

  const isAlreadyAdded = (item: SuggestionItem) => {
    return myTonightActivities.some(
      (a) => a.title.toLowerCase().trim() === item.title.toLowerCase().trim()
    );
  };

  const slotsRemaining = Math.max(0, maxSlots - mySlotsUsed);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.FOUR_XL}
      title={
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-violet-600 to-amber-500 text-white shadow-sm">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base sm:text-lg font-bold text-white tracking-tight">
                Tonite Inspiration
              </span>
              <span className="rounded-full bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-300 border border-violet-500/20">
                {slotsRemaining > 0 ? `${slotsRemaining} slot${slotsRemaining > 1 ? 's' : ''} left` : 'Slots full'}
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-normal">
              Decide your moves in seconds. Tap to lock directly into your evening plans.
            </p>
          </div>
        </div>
      }
      bodyClassName="p-4 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto"
    >
      {/* Destination / Scope Selector (Isolated to Modal) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Where are you spending tonite?
          </span>
        </div>

        <SegmentedControl<ScopeFilter>
          size={SegmentedControlSize.SM}
          value={modalScope}
          onChange={actionChangeScope}
          aria-label="Location scope"
          options={[
            {
              value: ScopeFilter.HOME,
              label: 'Staying In',
              icon: <Home className="h-3.5 w-3.5" />,
            },
            {
              value: ScopeFilter.CITY,
              label: `Out in ${selectedCity.city}`,
              icon: <Building2 className="h-3.5 w-3.5" />,
            },
            {
              value: ScopeFilter.WORLDWIDE,
              label: 'Worldwide',
              icon: <Globe className="h-3.5 w-3.5" />,
            },
          ]}
        />
      </div>

      {/* Mood Filter & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-zinc-855">
        {/* Mood Tabs via SelectableGroup */}
        <SelectableGroup<DecisiveMood>
          variant={SelectableItemVariant.CHIP}
          options={[
            { value: DecisiveMood.ALL, label: 'All Moves', accentColor: 'bg-white text-black font-semibold shadow-sm' },
            { value: DecisiveMood.COZY, label: '🛋️ Chill & Cozy', accentColor: 'bg-white text-black font-semibold shadow-sm' },
            { value: DecisiveMood.FOOD_DRINK, label: '🍷 Food & Drink', accentColor: 'bg-white text-black font-semibold shadow-sm' },
            { value: DecisiveMood.CINEMA_SHOWS, label: '🎬 Cinema & Shows', accentColor: 'bg-white text-black font-semibold shadow-sm' },
            { value: DecisiveMood.NIGHTLIFE, label: '⚡ Social & Out', accentColor: 'bg-white text-black font-semibold shadow-sm' },
          ]}
          value={selectedMood}
          onChange={actionSelectMood}
          gridClassName="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1"
        />

        {/* Decisive Tools: Pick For Me & AI Planner */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant={ButtonVariant.SECONDARY}
            size={ButtonSize.XS}
            leftIcon={<Shuffle className="h-3.5 w-3.5 text-amber-400" />}
            onClick={actionPickForMe}
            title="Roll a random decisive move"
            className="!rounded-lg border-zinc-750"
          >
            Pick For Me
          </Button>

          <Button
            variant={ButtonVariant.OUTLINE}
            size={ButtonSize.XS}
            disabled={isAiLoading}
            isLoading={isAiLoading}
            onClick={actionGenerateAi}
            leftIcon={<Sparkles className="h-3.5 w-3.5 text-violet-400" />}
            className="!rounded-lg border-violet-500/30 bg-violet-600/15 text-violet-200 hover:bg-violet-600/30"
          >
            {isAiLoading ? 'Brainstorming...' : 'AI Brainstorm'}
          </Button>

          {hasAiRun && (
            <IconButton
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              aria-label="Reset to curated ideas"
              title="Reset to curated ideas"
              variant={ButtonVariant.GHOST}
              size={ButtonSize.XS}
              onClick={actionResetAi}
              className="text-zinc-500 hover:text-zinc-300"
            />
          )}
        </div>
      </div>

      {/* Suggestion Cards Grid */}
      {filteredSuggestions.length === 0 ? (
        <div className="py-12 text-center space-y-3">
          <p className="text-sm text-zinc-400">No suggestions match this mood right now.</p>
          <Button
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            onClick={actionViewAllMoves}
            className="text-violet-400 hover:text-violet-300"
          >
            View all {modalScope} moves
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSuggestions.map((item) => (
            <SuggestionCard
              key={item.id}
              id={`suggestion-card-${item.id}`}
              suggestion={item}
              scope={modalScope}
              isHighlighted={highlightedId === item.id}
              alreadyInPlan={isAlreadyAdded(item)}
              isLocking={isLockingId === item.id}
              isDisabled={mySlotsUsed >= maxSlots}
              onLockIn={actionLockIn}
              onCustomize={actionCustomize}
            />
          ))}
        </div>
      )}
    </Modal>
  );
};
