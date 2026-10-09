import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles } from 'lucide-react';
import { useModal, useToast, useFilters, useActivities, useAuth } from '#shared/hooks';
import {
  Activity,
  ActivityCategory,
  TimeSlot,
  ActivityVibe,
  ScopeFilter,
  PlanScope,
  HomeCategory,
  CityCategory,
  AuthPromptReason,
  ModalType,
  ToastVariant,
  AddModalInitialData,
  BaseModalProps,
  Coordinates,
  ModalMaxWidth,
  ButtonVariant,
  ButtonSize,
} from '#shared/types';
import { getCategoriesForScope } from '#shared/data/categories';
import { VenuePickerWithMap } from '#features/places/VenuePickerWithMap';
import { Modal, InputField, Button } from '#shared/ui';
import { GuestAuthNotice } from './GuestAuthNotice';
import { PlanScopeCategorySelector } from './PlanScopeCategorySelector';
import { MatchingPlanNotice } from './MatchingPlanNotice';
import { HomeNookPicker } from './HomeNookPicker';
import { TimeSlotVibePicker } from './TimeSlotVibePicker';
import { PlanIdentityAttribution } from './PlanIdentityAttribution';

export type AddActivityModalProps = BaseModalProps<AddModalInitialData>;

export function AddActivityModal({
  isOpen,
  onClose,
  payload,
  onExitComplete,
}: AddActivityModalProps) {
  const { openModal } = useModal();
  const { triggerToast } = useToast();
  const { selectedCity, scope, setScope } = useFilters();
  const {
    addActivity,
    adoptIdea,
    activities,
    myTonightActivities,
    mySlotsUsed,
    maxSlots,
  } = useActivities();
  const { user } = useAuth();

  // When creating an activity, only HOME or CITY scopes are valid authoring targets.
  const getDefaultPlanScope = (currentScope: ScopeFilter): PlanScope =>
    currentScope === ScopeFilter.HOME ? PlanScope.HOME : PlanScope.CITY;

  const [planScope, setPlanScope] = useState<PlanScope>(getDefaultPlanScope(scope));
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ActivityCategory>(
    scope === ScopeFilter.HOME ? HomeCategory.RELAX : CityCategory.DINING
  );
  const [venueOrPlace, setVenueOrPlace] = useState('');
  const [venueAddress, setVenueAddress] = useState(
    payload?.venueAddress || ''
  );
  const [coords, setCoords] = useState<{ lat: number; lng: number }>();
  const [timeSlot, setTimeSlot] = useState<TimeSlot | undefined>();
  const [vibe, setVibe] = useState<ActivityVibe>(ActivityVibe.CHILL);
  const [submitting, setSubmitting] = useState(false);
  const [isAdoptingPlan, setIsAdoptingPlan] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>();
  const [touchedTitle, setTouchedTitle] = useState(false);
  const [postWithAlias, setPostWithAlias] = useState<boolean>(user?.useAlias !== false);

  // Suggested matching plan detection state
  const [matchingPlan, setMatchingPlan] = useState<Activity>();
  const [dismissedMatchId, setDismissedMatchId] = useState<number>();

  // Field Validation
  const getTitleError = (): string | undefined => {
    const trimmed = title.trim();
    if (!trimmed) {return 'Please describe what you are doing tonight.';}
    if (trimmed.length < 3) {return 'Plan must be at least 3 characters.';}
    if (trimmed.length > 140) {return 'Plan must be 140 characters or less.';}
    return undefined;
  };

  const getSlotError = (): string | undefined => {
    if (mySlotsUsed >= maxSlots) {
      return 'You already have 3 activities planned for tonight! Remove one to add a new plan.';
    }
    return undefined;
  };

  // Close handler that resets dismissed match and initial data
  const actionCloseModal = useCallback(() => {
    onClose();
    setDismissedMatchId(undefined);
    setTouchedTitle(false);
    setErrorMsg(undefined);
  }, [onClose]);

  // When modal closes, always return similar plan suggestion state and clear prefill
  useEffect(() => {
    if (!isOpen) {
      setDismissedMatchId(undefined);
    }
  }, [isOpen]);

  // Sync initial scope and prefilled data whenever modal opens
  useEffect(() => {
    if (isOpen) {
      if (payload) {
        const initialScope: PlanScope =
          payload.scope === PlanScope.HOME ||
          (!payload.venueOrPlace && scope === ScopeFilter.HOME)
            ? PlanScope.HOME
            : PlanScope.CITY;
        setPlanScope(initialScope);
        if (payload.category) {
          setCategory(payload.category);
        } else {
          setCategory(initialScope === PlanScope.HOME ? HomeCategory.RELAX : CityCategory.DINING);
        }
        setVenueOrPlace(payload.venueOrPlace || '');
        setVenueAddress(payload.venueAddress || '');
        setCoords(payload.coords || undefined);
        setTitle(payload.title || '');
        setDescription('');
      } else {
        const initialScope = getDefaultPlanScope(scope);
        setPlanScope(initialScope);
        setCategory(initialScope === PlanScope.HOME ? HomeCategory.RELAX : CityCategory.DINING);
        setVenueOrPlace('');
        setVenueAddress('');
        setCoords(undefined);
        setTitle('');
        setDescription('');
      }
    }
  }, [isOpen, scope, payload]);

  useEffect(() => {
    if (user) {
      setPostWithAlias(user.useAlias !== false);
    }
  }, [user]);

  // Handle plan scope switch between At Home and City
  const actionPlanScopeChange = (newScope: PlanScope) => {
    setPlanScope(newScope);
    const validCategories = getCategoriesForScope(newScope);
    if (!validCategories.some((c) => c.id === category)) {
      setCategory(validCategories[0].id);
    }
    setVenueOrPlace('');
    setCoords(undefined);
    setVenueAddress('');
  };

  // Smart Plan Matching: detect if user's proposed plan matches someone else's idea/location
  useEffect(() => {
    const cleanTitle = title.trim().toLowerCase();
    const cleanVenue = venueOrPlace.trim().toLowerCase();

    if (cleanTitle.length < 3 && cleanVenue.length < 3) {
      setMatchingPlan(undefined);
      return;
    }

    const STOP_WORDS = new Set([
      'the', 'and', 'with', 'for', 'from', 'that', 'this', 'some', 'have', 'tonight',
      'after', 'around', 'into', 'like', 'just', 'going', 'doing', 'plan', 'night',
      'some', 'time', 'more', 'over', 'then', 'them', 'they', 'what', 'when', 'will',
      'about', 'out', 'hour', 'hours', 'room', 'spot'
    ]);

    const getKeywords = (text: string) => {
      return text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
    };

    const titleKeywords = getKeywords(cleanTitle);

    let bestMatch: Activity | undefined;
    let highestScore = 0;

    for (const act of activities) {
      if (act.isAuthor || act.hasPlusOned) {continue;}
      if (myTonightActivities.some((m) => m.id === act.id)) {continue;}

      let score = 0;
      const actTitle = act.title.toLowerCase();
      const actVenue = (act.venueOrPlace || '').toLowerCase();

      const isUserHome = planScope === PlanScope.HOME;
      const isActHome = act.scope === PlanScope.HOME;

      if (!isUserHome && !isActHome && cleanVenue && actVenue) {
        if (cleanVenue === actVenue) {
          score += 60;
        } else if (cleanVenue.includes(actVenue) || actVenue.includes(cleanVenue)) {
          score += 45;
        }
      }

      const actKeywords = getKeywords(actTitle);
      const sharedKeywords = titleKeywords.filter((w) => actKeywords.includes(w));
      if (sharedKeywords.length > 0) {
        score += sharedKeywords.length * 30;
      }

      if (cleanTitle.length >= 5 && actTitle.includes(cleanTitle)) {
        score += 50;
      } else if (actTitle.length >= 5 && cleanTitle.includes(actTitle)) {
        score += 50;
      }

      if (isUserHome && isActHome && sharedKeywords.length > 0) {
        score += 35;
      }

      if (score > highestScore) {
        highestScore = score;
        bestMatch = act;
      }
    }

    if (highestScore >= 35 && bestMatch) {
      setMatchingPlan(bestMatch);
    } else {
      setMatchingPlan(undefined);
    }
  }, [title, venueOrPlace, category, planScope, activities, myTonightActivities]);

  const syncScopeWithPlan = (targetScope: PlanScope | undefined) => {
    if (targetScope === PlanScope.HOME && scope !== ScopeFilter.HOME) {
      setScope(ScopeFilter.HOME);
    } else if (targetScope === PlanScope.CITY && scope === ScopeFilter.HOME) {
      setScope(ScopeFilter.CITY);
    }
  };

  const actionAdoptPlan = async (plan: Activity) => {
    setIsAdoptingPlan(true);
    const res = await adoptIdea(plan);
    setIsAdoptingPlan(false);
    if (res.success) {
      syncScopeWithPlan(plan.scope);
      triggerToast('Joined plan! ✨', `+1 added to "${plan.title}"`);
      actionCloseModal();
    } else {
      setErrorMsg(res.error || 'Failed to join plan');
    }
  };

  const actionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouchedTitle(true);
    const titleErr = getTitleError();
    const slotErr = getSlotError();
    if (titleErr || slotErr) {
      return;
    }

    setSubmitting(true);
    setErrorMsg(undefined);

    const res = await addActivity({
      title: title.trim(),
      description: description.trim(),
      category,
      scope: planScope,
      venueOrPlace: venueOrPlace.trim(),
      venueAddress: venueAddress.trim() || undefined,
      coords,
      timeSlot: timeSlot && timeSlot !== TimeSlot.ANYTIME ? timeSlot : undefined,
      vibe,
      useAlias: postWithAlias,
      city: selectedCity.city,
      region: selectedCity.region,
    });

    setSubmitting(false);

    if (res.success) {
      syncScopeWithPlan(planScope);
      setTitle('');
      setDescription('');
      setVenueOrPlace('');
      setVenueAddress('');
      setCoords(undefined);
      setTimeSlot(undefined);
      setMatchingPlan(undefined);
      setDismissedMatchId(undefined);
      setTouchedTitle(false);
      setErrorMsg(undefined);
      actionCloseModal();
    } else {
      const errMsg = res.error || 'Failed to save tonight plan.';
      setErrorMsg(errMsg);
      triggerToast('Could not save plan', errMsg, ToastVariant.ERROR);
    }
  };

  const actionOpenCitySelector = () => {
    openModal(ModalType.CITY_SELECTOR);
  };

  const actionTitleBlur = () => {
    setTouchedTitle(true);
  };

  const actionTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value);
    setErrorMsg(undefined);
  };

  const actionDismissMatch = (matchId: string) => () => {
    setDismissedMatchId(matchId);
  };

  const actionRestoreMatch = () => {
    setDismissedMatchId(undefined);
  };

  const actionSelectVenue = (selectedV: string, selectedAddr?: string, selectedC?: Coordinates) => {
    setVenueOrPlace(selectedV);
    if (selectedAddr) {setVenueAddress(selectedAddr);}
    if (selectedC) {setCoords(selectedC);}
  };

  const actionToggleAlias = () => {
    setPostWithAlias((prev) => !prev);
  };

  const actionCategoryChange = setCategory;
  const actionVenueOrPlaceChange = setVenueOrPlace;
  const actionTimeSlotChange = setTimeSlot;
  const actionVibeChange = setVibe;

  const getTitlePlaceholder = () => {
    if (planScope === 'home') {
      return 'e.g. Sourdough pizza night & true-crime thriller marathon';
    }
    switch (category) {
      case 'movies':
        return 'e.g. Catching Dune 2 in 70mm IMAX with extra butter';
      case 'dining':
        return 'e.g. Midnight tonkotsu ramen counter run with gyoza';
      case 'nightlife':
        return 'e.g. Vinyl bar listening session & Mezcal cocktails';
      case 'music':
        return 'e.g. Underground jazz jam session in the basement';
      case 'outdoors':
        return 'e.g. Stargazing at the high viewpoint with hot spiced cider';
      default:
        return 'e.g. Late night art gallery walk & street tacos';
    }
  };

  const actionOpenAuthRegister = () => {
    openModal(ModalType.AUTH, AuthPromptReason.CREATE);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={actionCloseModal}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.LG}
      icon={<Sparkles className="h-5 w-5" />}
      title="What are you doing tonight?"
      subtitle={
        <span>
          Posting to <span className="font-semibold text-zinc-200">{selectedCity.displayName}</span> • Slot {mySlotsUsed + 1} of {maxSlots}
        </span>
      }
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button
            type="button"
            variant={ButtonVariant.GHOST}
            size={ButtonSize.SM}
            onClick={actionCloseModal}
            className="!rounded-xl text-zinc-400 hover:text-white"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="add-activity-form"
            variant={ButtonVariant.PRIMARY}
            size={ButtonSize.SM}
            disabled={submitting || mySlotsUsed >= maxSlots}
            isLoading={submitting}
            leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            className="!rounded-xl shadow-md shadow-violet-600/30"
          >
            {submitting
              ? 'Locking in...'
              : user?.isGuest
              ? 'Register & Lock in Plan'
              : 'Lock in Tonight’s Plan'}
          </Button>
        </div>
      }
    >
      <form id="add-activity-form" onSubmit={actionSubmit} noValidate className="space-y-4">
        {/* Guest Anti-Spam Notice */}
        {user?.isGuest && (
          <GuestAuthNotice
            onRegisterClick={actionOpenAuthRegister}
          />
        )}

        {/* Scope Selector: At Home vs Selected City & Category Grid */}
        <PlanScopeCategorySelector
          planScope={planScope}
          category={category}
          cityName={selectedCity.city}
          onScopeChange={actionPlanScopeChange}
          onCategoryChange={actionCategoryChange}
          onChangeCityClick={actionOpenCitySelector}
        />

        {/* Activity Title Input with UI InputField */}
        <div>
          <InputField
            label="What's the plan?"
            labelExtra={
              title.length >= 80 ? (
                <span
                  className={`text-[11px] font-mono transition-colors ${
                    title.length >= 130
                      ? 'text-rose-400 font-semibold'
                      : title.length >= 105
                      ? 'text-amber-400'
                      : 'text-zinc-500'
                  }`}
                >
                  {title.length}/140
                </span>
              ) : undefined
            }
            type="text"
            value={title}
            onBlur={actionTitleBlur}
            onChange={actionTitleChange}
            placeholder={getTitlePlaceholder()}
            maxLength={140}
            error={getTitleError() || getSlotError() || errorMsg}
            touched={touchedTitle || !!errorMsg}
            className="!text-sm"
          />

          {/* Collapsed link if user dismissed matching plan suggestion */}
          {matchingPlan && dismissedMatchId === matchingPlan.id && (
            <MatchingPlanNotice
              matchingPlan={matchingPlan}
              isDismissed={true}
              onDismiss={actionDismissMatch(matchingPlan.id)}
              onRestore={actionRestoreMatch}
              onAdoptPlan={actionAdoptPlan}
            />
          )}
        </div>

        {/* Similar Plan Detected Notice */}
        {matchingPlan && dismissedMatchId !== matchingPlan.id && (
          <MatchingPlanNotice
            matchingPlan={matchingPlan}
            isDismissed={false}
            isAdopting={isAdoptingPlan}
            onDismiss={actionDismissMatch(matchingPlan.id)}
            onRestore={actionRestoreMatch}
            onAdoptPlan={actionAdoptPlan}
          />
        )}

        {/* Venue Autocomplete or Home Nook */}
        {planScope === PlanScope.HOME ? (
          <HomeNookPicker
            venueOrPlace={venueOrPlace}
            onChangeVenueOrPlace={actionVenueOrPlaceChange}
          />
        ) : (
          <VenuePickerWithMap
            venue={venueOrPlace}
            address={venueAddress}
            lat={coords?.lat}
            lng={coords?.lng}
            city={selectedCity.city}
            category={category}
            onSelectVenue={actionSelectVenue}
          />
        )}

        {/* Time Slot & Vibe Picker */}
        <TimeSlotVibePicker
          timeSlot={timeSlot}
          onChangeTimeSlot={actionTimeSlotChange}
          vibe={vibe}
          onChangeVibe={actionVibeChange}
        />

        {/* Posting Identity & Alias Toggle */}
        <PlanIdentityAttribution
          user={user}
          postWithAlias={postWithAlias}
          onToggleAlias={actionToggleAlias}
        />
      </form>
    </Modal>
  );
};
