import React, { useState, useCallback } from 'react';
import { Sparkles, Shuffle, Home, Building2, Globe, RefreshCw } from 'lucide-react';
import { useModal, useToast } from '#shared/store/ui';
import { useAuth } from '#domains/auth';
import { useSelectedCity } from '#domains/places';
import { useTonightItinerary } from '#domains/activities';
import {
  ModalType,
  AuthPromptReason,
  ScopeFilter,
  PlanScope,
  SuggestionItem,
  ModalMaxWidth,
  SelectableItemVariant,
  ButtonVariant,
  ButtonSize,
  SuggestionsModalPayload,
  BaseModalProps,
  SlotAvailabilityStatus,
  ToastVariant,
  SegmentedControlSize,
  BadgeVariant,
  BadgeSize,
  IconSize,
  IconTone,
  LabelVariant,
  LabelAsTag,
} from '#shared/types';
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
import { useSuggestionsState } from '../state/useSuggestionsState';
import { DecisiveMood, isSuggestionInPlans } from '../utils/suggestionFilters';
import { SuggestionCard } from './SuggestionCard';

const MOOD_CHIP_ACCENT = 'bg-content-primary text-app-surface font-semibold shadow-sm';

export type SuggestionsModalProps = BaseModalProps<SuggestionsModalPayload>;

export function SuggestionsModal({ isOpen, onClose, payload, onExitComplete }: SuggestionsModalProps) {
  const triggerToast = useToast((s) => s.triggerToast);
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { addActivity, mySlotsUsed, maxSlots, myTonightActivities, resolveAvailableSlot } = useTonightItinerary();

  const [isLockingId, setIsLockingId] = useState<string>();

  const {
    modalScope,
    selectedMood,
    filteredSuggestions,
    isAiLoading,
    hasAiRun,
    highlightedId,
    generateAi,
    pickRandomSuggestion,
    changeScope,
    selectMood,
    resetAi,
    viewAllMoves,
  } = useSuggestionsState(payload?.initialScope ?? ScopeFilter.CITY, selectedCity?.city ?? '');

  const actionGenerateAi = async () => {
    const outcome = await generateAi();
    if (outcome === 'ai') {
      triggerToast('AI brainstorm complete ✨', 'Loaded fresh bespoke tonite ideas', ToastVariant.SUCCESS);
    } else {
      triggerToast('Curated picks refreshed', 'Showing tonite inspiration pool', ToastVariant.INFO);
    }
  };

  const actionPickForMe = useCallback(() => {
    const chosen = pickRandomSuggestion();
    if (!chosen) {
      return;
    }

    const cardEl = document.getElementById(`suggestion-card-${chosen.id}`);
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    triggerToast('Surprise pick! 🎲', `"${chosen.title}" selected`, ToastVariant.INFO);
  }, [pickRandomSuggestion, triggerToast]);

  const actionLockIn = async (item: SuggestionItem) => {
    const wasGuest = !useAuth.getState().user;
    if (wasGuest) {
      const authenticated = await useModal.getState().openAuthGate(AuthPromptReason.CREATE);
      if (!authenticated) {
        return;
      }
    }

    const slotRes = await resolveAvailableSlot();
    if (slotRes.status === SlotAvailabilityStatus.FULL) {
      useToast
        .getState()
        .triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
      return;
    }
    if (slotRes.status === SlotAvailabilityStatus.ERROR) {
      useToast.getState().triggerToast('Couldn’t verify tonight slots', slotRes.error, ToastVariant.ERROR);
      return;
    }

    if (!wasGuest) {
      setIsLockingId(item.id);
    }
    const activeCity = useSelectedCity.getState().selectedCity;
    const res = await addActivity({
      title: item.title,
      category: item.category,
      scope: modalScope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY,
      venueOrPlace: item.venueOrPlace,
      vibe: item.vibe,
      city: activeCity?.city,
      region: activeCity?.region,
      slot: slotRes.slot,
    });
    if (!wasGuest) {
      setIsLockingId(undefined);
    }

    if (res.ok) {
      useToast
        .getState()
        .triggerToast('Locked in for tonite! 🌙', `"${item.title}" added to your 3 slots`, ToastVariant.SUCCESS);
      if (!wasGuest) {
        onClose();
      }
    } else {
      useToast.getState().triggerToast('Could not add plan', res.error || 'Please try again.', ToastVariant.ERROR);
    }
  };

  const actionCustomize = async (item: SuggestionItem) => {
    const wasGuest = !useAuth.getState().user;
    if (wasGuest) {
      const authenticated = await useModal.getState().openAuthGate(AuthPromptReason.CREATE);
      if (!authenticated) {
        return;
      }
    }

    const slotRes = await resolveAvailableSlot();
    if (slotRes.status === SlotAvailabilityStatus.FULL) {
      useToast
        .getState()
        .triggerToast('All 3 slots locked', 'Your tonight itinerary is full (3 max).', ToastVariant.WARNING);
      return;
    }
    if (slotRes.status === SlotAvailabilityStatus.ERROR) {
      useToast.getState().triggerToast('Couldn’t verify tonight slots', slotRes.error, ToastVariant.ERROR);
      return;
    }

    useModal.getState().openModal(ModalType.ADD_ACTIVITY, {
      title: item.title,
      category: item.category,
      venueOrPlace: item.venueOrPlace,
      scope: modalScope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY,
      slot: slotRes.slot,
    });
  };

  const actionChangeScope = (newScope: ScopeFilter) => {
    changeScope(newScope);
  };

  const actionSelectMood = (moodId: DecisiveMood) => {
    selectMood(moodId);
  };

  const actionResetAi = () => {
    resetAi();
  };

  const actionViewAllMoves = () => {
    viewAllMoves();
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
        <Badge variant={BadgeVariant.ACCENT} size={BadgeSize.XS}>
          {slotsRemaining > 0 ? `${slotsRemaining} slot${slotsRemaining > 1 ? 's' : ''} left` : 'Slots full'}
        </Badge>
      }
      subtitle="Decide your moves in seconds. Tap to lock directly into your evening plans."
      bodyClassName="max-h-[75vh]"
    >
      <Stack lg>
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
                label: selectedCity ? `Out in ${selectedCity.city}` : 'Out in My City',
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

        <Row wrap between sm>
          <SelectableGroup<DecisiveMood>
            variant={SelectableItemVariant.CHIP}
            options={[
              { value: DecisiveMood.ALL, label: 'All Moves', accentColor: MOOD_CHIP_ACCENT },
              { value: DecisiveMood.COZY, label: '🛋️ Chill & Cozy', accentColor: MOOD_CHIP_ACCENT },
              {
                value: DecisiveMood.FOOD_DRINK,
                label: '🍷 Food & Drink',
                accentColor: MOOD_CHIP_ACCENT,
              },
              {
                value: DecisiveMood.CINEMA_SHOWS,
                label: '🎬 Cinema & Shows',
                accentColor: MOOD_CHIP_ACCENT,
              },
              {
                value: DecisiveMood.NIGHTLIFE,
                label: '⚡ Social & Out',
                accentColor: MOOD_CHIP_ACCENT,
              },
            ]}
            value={selectedMood}
            onChange={actionSelectMood}
          />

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
                alreadyInPlan={isSuggestionInPlans(item, myTonightActivities)}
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
