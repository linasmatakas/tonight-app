import React, { useState, useEffect } from 'react';
import { Sparkles, MapPin, Clock, Home, Plus, Building2 } from 'lucide-react';
import { useModal } from '../../../context/ModalContext';
import { useFilters } from '../../../context/FilterContext';
import { useActivities } from '../../../context/ActivitiesContext';
import { useAuth } from '../../../context/AuthContext';
import {
  Activity,
  ActivityCategory,
  TimeSlot,
  TimeSlotEnum,
  TIME_SLOT_PRESETS,
  ActivityVibe,
  ACTIVITY_VIBES,
  ScopeFilter,
  PlanScope,
  HomeCategory,
  CityCategory,
  AuthPromptReason,
  ModalType,
  ToastVariantEnum,
} from '../../../types';
import { isHomeActivity } from '../../../utils/activity';
import { getCategoriesForScope } from '../../../data/categories';
import { VenuePickerWithMap } from '../places/VenuePickerWithMap';
import { Modal, InputField, Button, Badge, Avatar, Label, SelectableItem } from '../../ui';

export const AddActivityModal: React.FC = () => {
  const {
    activeModal,
    closeModal,
    openModal,
    triggerToast,
  } = useModal();
  const { selectedCity, scope } = useFilters();
  const {
    addActivity,
    adoptIdea,
    activities,
    myTonightActivities,
    mySlotsUsed,
    maxSlots,
  } = useActivities();

  const isAddModalOpen = activeModal?.type === ModalType.ADD_ACTIVITY;
  const addModalInitialData = activeModal?.type === ModalType.ADD_ACTIVITY ? activeModal.payload : undefined;
  const { user } = useAuth();

  // When creating an activity, only HOME or CITY scopes are valid authoring targets.
  // If the user was browsing Region/Worldwide, default to CITY.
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
    addModalInitialData?.venueAddress || ''
  );
  const [coords, setCoords] = useState<{ lat: number; lng: number }>();
  const [timeSlot, setTimeSlot] = useState<TimeSlot | undefined>(); // Optional by default (Anytime)
  const [vibe, setVibe] = useState<ActivityVibe>(ActivityVibe.CHILL);
  const [submitting, setSubmitting] = useState(false);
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
  const handleCloseModal = React.useCallback(() => {
    closeModal();
    setDismissedMatchId(undefined);
    setTouchedTitle(false);
    setErrorMsg(undefined);
  }, [closeModal]);

  // When modal closes, always return similar plan suggestion state and clear prefill
  useEffect(() => {
    if (!isAddModalOpen) {
      setDismissedMatchId(undefined);
    }
  }, [isAddModalOpen]);

  // Sync initial scope and prefilled data whenever modal opens
  useEffect(() => {
    if (isAddModalOpen) {
      if (addModalInitialData) {
        const initialScope: PlanScope =
          addModalInitialData.scope === ScopeFilter.HOME ||
          (!addModalInitialData.venueOrPlace && scope === ScopeFilter.HOME)
            ? PlanScope.HOME
            : PlanScope.CITY;
        setPlanScope(initialScope);
        if (addModalInitialData.category) {
          setCategory(addModalInitialData.category);
        } else {
          setCategory(initialScope === PlanScope.HOME ? HomeCategory.RELAX : CityCategory.DINING);
        }
        setVenueOrPlace(addModalInitialData.venueOrPlace || '');
        setVenueAddress(addModalInitialData.venueAddress || '');
        if (addModalInitialData.coords) {
          setCoords(addModalInitialData.coords);
        } else {
          setCoords(undefined);
        }
        if (addModalInitialData.title) {
          setTitle(addModalInitialData.title);
        } else {
          setTitle('');
        }
        setDescription('');
      } else {
        const initialScope = getDefaultPlanScope(scope);
        setPlanScope(initialScope);
        if (initialScope === PlanScope.HOME) {
          setCategory(HomeCategory.RELAX);
          setVenueOrPlace('');
          setVenueAddress('');
        } else {
          setCategory(CityCategory.DINING);
          setVenueOrPlace('');
          setVenueAddress('');
        }
        setCoords(undefined);
        setTitle('');
        setDescription('');
      }
    }
  }, [isAddModalOpen, scope, addModalInitialData]);

  useEffect(() => {
    if (user) {
      setPostWithAlias(user.useAlias !== false);
    }
  }, [user]);

  // Handle plan scope switch between At Home and City
  const handlePlanScopeChange = (newScope: PlanScope) => {
    setPlanScope(newScope);
    const validCategories = getCategoriesForScope(newScope);
    if (!validCategories.some((c) => c.id === category)) {
      setCategory(validCategories[0].id);
    }
    setVenueOrPlace('');
    setCoords(undefined);
    setVenueAddress('');
  };

  // Filter categories for current scope (only Home vs City)
  const activeCategories = getCategoriesForScope(planScope);

  // Time slot presets (bound to domain enum)
  const timePresets = TIME_SLOT_PRESETS;
  const vibes = ACTIVITY_VIBES;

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

      const isUserHome = planScope === PlanScope.HOME || isHomeActivity({ category, venueOrPlace: cleanVenue });
      const isActHome = isHomeActivity(act);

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

  const handleSubmit = async (e: React.FormEvent) => {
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
      venueOrPlace: venueOrPlace.trim(),
      venueAddress: venueAddress.trim() || undefined,
      lat: coords?.lat,
      lng: coords?.lng,
      timeSlot: timeSlot && timeSlot !== TimeSlotEnum.ANYTIME && !timeSlot.startsWith(TimeSlotEnum.ANYTIME) ? (timeSlot.trim() as TimeSlot) : undefined,
      vibe,
      useAlias: postWithAlias,
      city: selectedCity.city,
      region: selectedCity.region,
    });

    setSubmitting(false);

    if (res.success) {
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
      closeModal();
    } else {
      const errMsg = res.error || 'Failed to save tonight plan.';
      setErrorMsg(errMsg);
      triggerToast('Could not save plan', errMsg, ToastVariantEnum.ERROR);
    }
  };

  return (
    <Modal
      isOpen={isAddModalOpen}
      onClose={handleCloseModal}
      maxWidth="lg"
      showScrollHint={true}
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
            variant="ghost"
            size="sm"
            onClick={handleCloseModal}
            className="!rounded-xl text-zinc-400 hover:text-white"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="add-activity-form"
            variant="primary"
            size="sm"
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
      <form id="add-activity-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Guest Anti-Spam Notice */}
            {user?.isGuest && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-amber-100 block">Registration Required to Publish</span>
                    <span className="text-[11px] text-amber-200/80">
                      To prevent spam and advertising bots, posting plans is reserved for registered members.
                    </span>
                  </div>
                  <Button
                    variant="primary"
                    size="xs"
                    onClick={() => {
                      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
                    }}
                    className="shrink-0 font-bold !bg-amber-500 hover:!bg-amber-400 !text-zinc-950"
                  >
                    Register Free
                  </Button>
                </div>
              </div>
            )}

            {/* Scope Selector: At Home vs Selected City */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <Label variant="uppercase-muted">
                  Where is this happening?
                </Label>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    openModal(ModalType.CITY_SELECTOR);
                  }}
                  className="!text-[11px] !p-0 !h-auto text-zinc-400 hover:!text-amber-300 font-medium"
                  title="Change location in header"
                >
                  Change city ({selectedCity.city})
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant={planScope === PlanScope.HOME ? 'outline' : 'secondary'}
                  size="sm"
                  onClick={() => handlePlanScopeChange(PlanScope.HOME)}
                  className={`!rounded-xl !py-2.5 !px-3 font-medium border ${
                    planScope === PlanScope.HOME
                      ? '!border-amber-500/50 !bg-amber-500/15 !text-amber-300 font-semibold shadow-sm'
                      : '!border-zinc-800 !bg-zinc-900/60 !text-zinc-400 hover:!border-zinc-700 hover:!text-zinc-200'
                  }`}
                  leftIcon={<Home className="h-4 w-4 text-amber-400" />}
                >
                  At Home
                </Button>
                <Button
                  variant={planScope === PlanScope.CITY ? 'outline' : 'secondary'}
                  size="sm"
                  onClick={() => handlePlanScopeChange(PlanScope.CITY)}
                  className={`!rounded-xl !py-2.5 !px-3 font-medium border ${
                    planScope === PlanScope.CITY
                      ? '!border-violet-500/50 !bg-violet-500/15 !text-violet-300 font-semibold shadow-sm'
                      : '!border-zinc-800 !bg-zinc-900/60 !text-zinc-400 hover:!border-zinc-700 hover:!text-zinc-200'
                  }`}
                  leftIcon={<Building2 className="h-4 w-4 text-violet-400" />}
                >
                  {selectedCity.city}
                </Button>
              </div>
            </div>

            {/* Category Select */}
            <div>
              <Label variant="uppercase-muted" className="mb-2">
                {planScope === PlanScope.HOME ? 'At Home Activity Type' : 'Category'}
              </Label>
              <div className={`grid gap-1.5 ${planScope === PlanScope.HOME ? 'grid-cols-3 sm:grid-cols-3' : 'grid-cols-4 sm:grid-cols-4'}`}>
                {activeCategories.map((cat) => {
                  const isSelected = category === cat.id;
                  return (
                    <SelectableItem
                      key={cat.id}
                      variant="card"
                      isSelected={isSelected}
                      onClick={() => setCategory(cat.id)}
                      icon={cat.emoji}
                      label={cat.name}
                      accentColor={cat.accentColor}
                    />
                  );
                })}
              </div>
            </div>

            {/* Activity Title Input with UI InputField */}
            <div>
              <InputField
                id="activity-title-input"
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
                onBlur={() => setTouchedTitle(true)}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrorMsg(undefined);
                }}
                placeholder={
                  planScope === 'home'
                    ? 'e.g. Sourdough pizza night & true-crime thriller marathon'
                    : category === 'movies'
                    ? 'e.g. Catching Dune 2 in 70mm IMAX with extra butter'
                    : category === 'dining'
                    ? 'e.g. Midnight tonkotsu ramen counter run with gyoza'
                    : category === 'nightlife'
                    ? 'e.g. Vinyl bar listening session & Mezcal cocktails'
                    : category === 'music'
                    ? 'e.g. Underground jazz jam session in the basement'
                    : category === 'outdoors'
                    ? 'e.g. Stargazing at the high viewpoint with hot spiced cider'
                    : 'e.g. Late night art gallery walk & street tacos'
                }
                maxLength={140}
                error={getTitleError() || getSlotError() || errorMsg}
                touched={touchedTitle || !!errorMsg}
                className="!text-sm"
              />

              {/* Return suggestion link if user dismissed but wants it back */}
              {matchingPlan && dismissedMatchId === matchingPlan.id && (
                <div className="flex items-center justify-between text-[11px] text-zinc-400 bg-zinc-900/60 border border-zinc-800/80 rounded-lg px-2.5 py-1.5 mt-1.5">
                  <span className="truncate mr-2">
                    Similar plan found: <strong className="text-zinc-300">"{matchingPlan.title}"</strong>
                  </span>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setDismissedMatchId(undefined)}
                    className="!text-amber-400 hover:!text-amber-300 font-medium underline shrink-0 !p-0 !h-auto"
                  >
                    Show suggestion
                  </Button>
                </div>
              )}
            </div>

            {/* Similar Plan Detected: Suggest to +1 or make new one */}
            {matchingPlan && dismissedMatchId !== matchingPlan.id && (
              <div
                className="rounded-xl border border-amber-500/50 bg-gradient-to-br from-amber-950/40 via-zinc-900 to-zinc-950 p-3.5 text-xs shadow-xl ring-1 ring-amber-500/30 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-amber-300 font-semibold text-xs sm:text-sm">
                    <Sparkles className="h-4 w-4 text-amber-400 shrink-0 animate-pulse" />
                    <span>Similar plan already happening tonight!</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => setDismissedMatchId(matchingPlan.id)}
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
                    variant="primary"
                    size="xs"
                    onClick={async () => {
                      const res = await adoptIdea(matchingPlan);
                      if (res.success) {
                        triggerToast('Joined plan! ✨', `+1 added to "${matchingPlan.title}"`);
                        handleCloseModal();
                      } else {
                        setErrorMsg(res.error || 'Failed to join plan');
                      }
                    }}
                    className="!bg-amber-400 hover:!bg-amber-300 !text-zinc-950 font-bold shadow-md shadow-amber-950/40"
                    leftIcon={<Plus className="h-3.5 w-3.5 stroke-[2.5]" />}
                  >
                    +1 Join This Plan ({matchingPlan.plusOnesCount + 1})
                  </Button>

                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => setDismissedMatchId(matchingPlan.id)}
                    className="!border-zinc-700/80 !bg-zinc-800/80 hover:!bg-zinc-700 text-zinc-200 font-medium"
                  >
                    Make as New Separate Plan
                  </Button>
                </div>
              </div>
            )}

            {/* Venue Autocomplete or Home Nook */}
            {planScope === PlanScope.HOME ? (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <Label htmlFor="activity-home-nook-input" variant="uppercase-muted">
                    Cozy Space / Nook
                  </Label>
                  {venueOrPlace.length >= 20 ? (
                    <span
                      className={`text-[11px] font-mono transition-colors ${
                        venueOrPlace.length >= 24
                          ? 'text-rose-400 font-semibold'
                          : 'text-amber-400'
                      }`}
                    >
                      {venueOrPlace.length}/24
                    </span>
                  ) : (
                    <span className="text-[10px] text-zinc-500 font-normal">Optional</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {['Living Room Fort', 'Reading Nook', 'Home Kitchen', 'Bed with Pillows', 'Balcony / Porch'].map((room) => (
                    <SelectableItem
                      key={room}
                      variant="chip"
                      isSelected={venueOrPlace === room}
                      onClick={() => setVenueOrPlace(venueOrPlace === room ? '' : room)}
                      label={room}
                      accentColor="border-amber-500/50 bg-amber-500/15 text-amber-300 font-semibold"
                    />
                  ))}
                </div>
                <InputField
                  id="activity-home-nook-input"
                  type="text"
                  value={venueOrPlace}
                  onChange={(e) => setVenueOrPlace(e.target.value.slice(0, 24))}
                  maxLength={24}
                  placeholder="e.g. Living Room, Blanket Fort, Balcony"
                  icon={<Home className="h-3.5 w-3.5 text-zinc-500" />}
                />
              </div>
            ) : (
              <VenuePickerWithMap
                venue={venueOrPlace}
                address={venueAddress}
                lat={coords?.lat}
                lng={coords?.lng}
                city={selectedCity.city}
                category={category}
                onSelectVenue={(selectedV, selectedAddr, selectedC) => {
                  setVenueOrPlace(selectedV);
                  if (selectedAddr) {setVenueAddress(selectedAddr);}
                  if (selectedC) {setCoords(selectedC);}
                }}
              />
            )}

            {/* Time Slot & Vibe */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label htmlFor="activity-time-select" variant="uppercase-muted">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-zinc-400" />
                      Time Slot
                    </span>
                  </Label>
                  <span className="text-[10px] text-zinc-500 font-normal">Optional</span>
                </div>
                <select
                  id="activity-time-select"
                  value={timeSlot || TimeSlotEnum.ANYTIME}
                  onChange={(e) => {
                    const val = e.target.value as TimeSlot;
                    setTimeSlot(val === TimeSlotEnum.ANYTIME ? undefined : val);
                  }}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs text-zinc-100 cursor-pointer focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
                >
                  <option value={TimeSlotEnum.ANYTIME} className="bg-zinc-900 text-zinc-400">
                    Anytime / Flexible (No specific time)
                  </option>
                  {timePresets.filter((t) => t !== TimeSlotEnum.ANYTIME).map((t) => (
                    <option key={t} value={t} className="bg-zinc-900 text-zinc-100">
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label variant="uppercase-muted" className="mb-1">
                  Vibe
                </Label>
                <div className="flex flex-wrap gap-1.5">
                  {vibes.map((v) => (
                    <SelectableItem
                      key={v}
                      variant="chip"
                      isSelected={vibe === v}
                      onClick={() => setVibe(v)}
                      label={v}
                      className="capitalize"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Posting Identity & Alias Toggle */}
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar
                    name={(postWithAlias ? user?.anonymousAlias : (user?.displayName || user?.email?.split('@')[0])) || 'A'}
                    color={user?.avatarColor || 'bg-violet-600'}
                    size="sm"
                    isAnonymous={postWithAlias}
                  />
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-semibold text-zinc-200 truncate">
                        {postWithAlias ? (user?.anonymousAlias || 'Anonymous Owl') : (user?.displayName || user?.email?.split('@')[0] || 'Member')}
                      </span>
                      <Badge
                        variant={postWithAlias ? 'violet' : 'emerald'}
                        size="xs"
                      >
                        {postWithAlias ? 'Alias Active' : 'Display Name'}
                      </Badge>
                    </div>
                    <span className="text-[10px] text-zinc-400">
                      {postWithAlias
                        ? 'Posted under your private alias. Your real identity remains private.'
                        : 'Posted under your public display name. Updates automatically if changed.'}
                    </span>
                  </div>
                </div>

                {/* Toggle Alias On / Off */}
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setPostWithAlias(!postWithAlias)}
                  className={`relative shrink-0 !rounded-lg !px-2.5 !py-1.5 font-medium border ${
                    postWithAlias
                      ? '!border-indigo-500/40 !bg-indigo-950/30 !text-indigo-300 hover:!bg-indigo-950/50'
                      : '!border-emerald-500/40 !bg-emerald-950/30 !text-emerald-300 hover:!bg-emerald-950/50'
                  }`}
                  title={postWithAlias ? 'Click to turn off alias and post with display name' : 'Click to use your anonymous alias'}
                >
                  {postWithAlias ? 'Turn Off Alias' : 'Use Alias'}
                </Button>
              </div>
            </div>
        </form>
    </Modal>
  );
};
