import React, { useState, useMemo, useCallback } from 'react';
import {
  Sparkles,
  Shuffle,
  Home,
  Building2,
  Globe,
  RefreshCw,
} from 'lucide-react';
import { useModal, useToast, useFilters, useActivities, useAuth } from '#shared/hooks';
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
  BadgeVariant,
  BadgeSize,
  IconSize,
  IconTone,
  LabelVariant,
  LabelAsTag,
} from '#shared/types';
import { getSuggestionsForScope } from '#shared/data/categories';
import { suggestionsApi } from '#shared/services/api';
import {
  Modal,
  Button,
  Icon,
  IconButton,
  SegmentedControl,
  SelectableGroup,
  Badge,
  Card,
  Divider,
  EmptyState,
  Label,
  Stack,
  Row,
} from '#shared/ui';
import { SuggestionCard } from './SuggestionCard';

enum DecisiveMood {
  ALL = 'all',
  COZY = 'cozy',
  FOOD_DRINK = 'food_drink',
  CINEMA_SHOWS = 'cinema_shows',
  NIGHTLIFE = 'nightlife',
}

const MOOD_CHIP_ACCENT = 'bg-content-primary text-app-surface font-semibold shadow-sm';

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
  const isGuest = !user;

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
    if (isGuest) {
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
    if (isGuest) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      return;
    }

    if (mySlotsUsed >= maxSlots) {
      triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
      return;
    }

    openModal(ModalType.ADD_ACTIVITY, {
      title: item.title,
      category: item.category,
      venueOrPlace: item.venueOrPlace,
      scope: modalScope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY,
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
      icon={<Icon icon={Sparkles} size={IconSize.MD} />}
      title="Tonite Inspiration"
      badge={
        <Badge variant={BadgeVariant.VIOLET} size={BadgeSize.XS}>
          {slotsRemaining > 0 ? `${slotsRemaining} slot${slotsRemaining > 1 ? 's' : ''} left` : 'Slots full'}
        </Badge>
      }
      subtitle="Decide your moves in seconds. Tap to lock directly into your evening plans."
      bodyClassName="max-h-[75vh]"
    >
      <Stack lg>
        {/* Destination / Scope Selector (Isolated to Modal) */}
        <Card compact className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Label as={LabelAsTag.SPAN} variant={LabelVariant.UPPERCASE_MUTED}>
            Where are you spending tonite?
          </Label>

          <SegmentedControl<ScopeFilter>
            size={SegmentedControlSize.SM}
            value={modalScope}
            onChange={actionChangeScope}
            aria-label="Location scope"
            options={[
              {
                value: ScopeFilter.HOME,
                label: 'Staying In',
                icon: <Icon icon={Home} size={IconSize.SM} />,
              },
              {
                value: ScopeFilter.CITY,
                label: `Out in ${selectedCity.city}`,
                icon: <Icon icon={Building2} size={IconSize.SM} />,
              },
              {
                value: ScopeFilter.WORLDWIDE,
                label: 'Worldwide',
                icon: <Icon icon={Globe} size={IconSize.SM} />,
              },
            ]}
          />
        </Card>

        {/* Mood Filter & Controls */}
        <Row wrap between sm>
          {/* Mood Tabs via SelectableGroup */}
          <SelectableGroup<DecisiveMood>
            variant={SelectableItemVariant.CHIP}
            options={[
              { value: DecisiveMood.ALL, label: 'All Moves', accentColor: MOOD_CHIP_ACCENT },
              { value: DecisiveMood.COZY, label: '🛋️ Chill & Cozy', accentColor: MOOD_CHIP_ACCENT },
              { value: DecisiveMood.FOOD_DRINK, label: '🍷 Food & Drink', accentColor: MOOD_CHIP_ACCENT },
              { value: DecisiveMood.CINEMA_SHOWS, label: '🎬 Cinema & Shows', accentColor: MOOD_CHIP_ACCENT },
              { value: DecisiveMood.NIGHTLIFE, label: '⚡ Social & Out', accentColor: MOOD_CHIP_ACCENT },
            ]}
            value={selectedMood}
            onChange={actionSelectMood}
            gridClassName="flex items-center gap-1.5 overflow-x-auto scrollbar-hidden pb-1"
          />

          {/* Decisive Tools: Pick For Me & AI Planner */}
          <Row sm className="shrink-0">
            <Button
              variant={ButtonVariant.SECONDARY}
              size={ButtonSize.XS}
              leftIcon={<Icon icon={Shuffle} size={IconSize.SM} tone={IconTone.WARNING} />}
              onClick={actionPickForMe}
              title="Roll a random decisive move"
            >
              Pick For Me
            </Button>

            <Button
              variant={ButtonVariant.ACCENT_SOFT}
              size={ButtonSize.XS}
              disabled={isAiLoading}
              isLoading={isAiLoading}
              onClick={actionGenerateAi}
              leftIcon={<Icon icon={Sparkles} size={IconSize.SM} tone={IconTone.ACCENT} />}
            >
              {isAiLoading ? 'Brainstorming...' : 'AI Brainstorm'}
            </Button>

            {hasAiRun && (
              <IconButton
                icon={<Icon icon={RefreshCw} size={IconSize.SM} />}
                aria-label="Reset to curated ideas"
                title="Reset to curated ideas"
                variant={ButtonVariant.GHOST}
                size={ButtonSize.XS}
                onClick={actionResetAi}
              />
            )}
          </Row>
        </Row>

        <Divider />

        {/* Suggestion Cards Grid */}
        {filteredSuggestions.length === 0 ? (
          <EmptyState
            compact
            title="No suggestions match this mood right now."
            action={{
              label: `View all ${modalScope} moves`,
              onClick: actionViewAllMoves,
              variant: ButtonVariant.ACCENT_SOFT,
            }}
          />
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
      </Stack>
    </Modal>
  );
}
