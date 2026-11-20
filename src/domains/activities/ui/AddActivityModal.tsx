import React, { useState } from 'react';
import { Sparkles, Home, Building2, Clock } from 'lucide-react';
import { useFilters, useModal, useToast, useAppForm } from '#shared/hooks';
import { useAuth } from '#domains/auth';
import {
  useActivities,
  ActivityMutationErrorCode,
} from '../store/useActivities';
import {
  ActivityCategory,
  AuthPromptReason,
  TimeSlot,
  TIME_SLOT_PRESETS,
  ActivityVibe,
  ACTIVITY_VIBES,
  PlanScope,
  AddModalInitialData,
  BaseModalProps,
  Coordinates,
  ModalMaxWidth,
  ModalType,
  ToastVariant,
  ButtonVariant,
  ButtonSize,
  SelectableItemVariant,
  LabelVariant,
  LayoutJustify,
  IconSize,
  IconTone,
} from '#shared/types';
import { getCategoryOptionsForScope, resolveCategoryForScope } from '#shared/data/categories';
import { createActivityFormSchema } from '#shared/schemas/activities';
import { buildAddActivityRequest } from '../utils/activityForm';
import { VenuePickerWithMap } from '#domains/places';
import {
  Modal,
  InputField,
  Button,
  SelectableGroup,
  Select,
  SelectOption,
  SelectableOption,
  Form,
  FormErrorBanner,
  Row,
  Stack,
  Icon,
} from '#shared/ui';
import { MatchingPlanNotice } from './MatchingPlanNotice';
import { HomeNookPicker } from './HomeNookPicker';
import { PlanIdentityAttribution } from './PlanIdentityAttribution';

const ADD_ACTIVITY_FORM_ID = 'add-activity-form';

const VIBE_OPTIONS = ACTIVITY_VIBES.map((v) => ({
  value: v,
  label: <span className="capitalize">{v}</span>,
}));

const SCOPE_OPTIONS = [
  {
    value: PlanScope.HOME,
    label: 'At Home',
    icon: <Icon icon={Home} size={IconSize.MD} tone={IconTone.WARNING} />,
    accentColor: 'border-warning-line bg-warning-surface ring-1 ring-warning-line text-warning-content',
  },
  {
    value: PlanScope.CITY,
    label: 'In the City',
    icon: <Icon icon={Building2} size={IconSize.MD} tone={IconTone.ACCENT} />,
    accentColor: 'border-accent-line bg-accent-surface ring-1 ring-accent-line text-accent-content',
  },
];

const CATEGORY_OPTIONS_BY_SCOPE: Record<PlanScope, SelectableOption<ActivityCategory>[]> = {
  [PlanScope.HOME]: getCategoryOptionsForScope(PlanScope.HOME),
  [PlanScope.CITY]: getCategoryOptionsForScope(PlanScope.CITY),
};

const TIME_SLOT_OPTIONS: SelectOption<TimeSlot>[] = [
  {
    value: TimeSlot.ANYTIME,
    label: 'Anytime / Flexible',
    sublabel: 'No specific time',
  },
  ...TIME_SLOT_PRESETS.filter((t) => t !== TimeSlot.ANYTIME).map((t) => ({
    value: t,
    label: t,
  })),
];

export type AddActivityModalProps = BaseModalProps<AddModalInitialData>;

export function AddActivityModal({
  isOpen,
  onClose,
  payload,
  onExitComplete,
}: AddActivityModalProps) {
  const { selectedCity } = useFilters();
  const { openModal } = useModal();
  const { triggerToast } = useToast();
  const { addActivity } = useActivities();
  const { user } = useAuth();

  const [isAdoptingPlan, setIsAdoptingPlan] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | undefined>(undefined);

  const initialScope = payload?.scope ?? PlanScope.CITY;

  const form = useAppForm({
    schema: createActivityFormSchema,
    defaultValues: {
      title: payload?.title ?? '',
      category: resolveCategoryForScope(payload?.category, initialScope),
      scope: initialScope,
      venueOrPlace: payload?.venueOrPlace ?? '',
      venueAddress: payload?.venueAddress ?? '',
      coords: payload?.coords,
      timeSlot: TimeSlot.ANYTIME,
      vibe: ActivityVibe.CHILL,
      useAlias: user?.useAlias !== false,
    },
    disabled: isAdoptingPlan,
  });

  const { isSubmitting, isDisabled } = form;
  const scope = form.useFieldValue('scope');

  // Cascading resets when plan scope switches between At Home and City
  const actionPlanScopeChange = (newScope: PlanScope) => {
    form.resetDependentFields({
      category: resolveCategoryForScope(undefined, newScope),
      venueOrPlace: '',
      venueAddress: '',
      coords: undefined,
    });
  };

  const actionSubmit = form.handleSubmit(async (data) => {
    setErrorMsg(undefined);

    const res = await addActivity(buildAddActivityRequest(data, selectedCity));

    if (res.ok) {
      triggerToast(
        'Plan locked in for tonight! 🌙',
        `${res.slotsRemaining} slots remaining today.`,
        ToastVariant.SUCCESS
      );
      onClose();
      return;
    }

    if (res.code === ActivityMutationErrorCode.AUTH_REQUIRED) {
      openModal(ModalType.AUTH, AuthPromptReason.CREATE);
      triggerToast('Registration Required 🛡️', res.error, ToastVariant.WARNING);
    } else if (res.code === ActivityMutationErrorCode.SLOTS_FULL) {
      triggerToast('Daily limit reached', res.error, ToastVariant.WARNING);
    }
    setErrorMsg(res.error || 'Failed to save tonight plan.');
  });

  const actionSelectVenue = (selectedAddr?: string, selectedCoords?: Coordinates) => {
    form.setValue('venueAddress', selectedAddr ?? '');
    form.setValue('coords', selectedCoords);
  };

  const actionAdoptingChange = (adopting: boolean) => {
    setIsAdoptingPlan(adopting);
  };

  const actionMatchingError = (message?: string) => {
    setErrorMsg(message);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.LG}
      icon={<Icon icon={Sparkles} size={IconSize.LG} />}
      title="What are you doing tonight?"
      footer={
        <Row justify={LayoutJustify.END} fullWidth>
          <Button
            type="submit"
            form={ADD_ACTIVITY_FORM_ID}
            variant={ButtonVariant.PRIMARY}
            size={ButtonSize.SM}
            disabled={isDisabled}
            isLoading={isSubmitting}
            leftIcon={<Icon icon={Sparkles} size={IconSize.SM} />}
          >
            {isSubmitting ? 'Locking in...' : 'Lock in Tonight’s Plan'}
          </Button>
        </Row>
      }
    >
      <Form id={ADD_ACTIVITY_FORM_ID} onSubmit={actionSubmit}>
        <FormErrorBanner message={errorMsg} />

        {/* Scope Selector: At Home vs Selected City */}
        <SelectableGroup<PlanScope>
          {...form.getField('scope', {
            onCustomChange: actionPlanScopeChange,
          })}
          label="Where is this happening?"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          labelExtra={
            <span className="text-caption font-medium">
              {selectedCity.city}
            </span>
          }
          variant={SelectableItemVariant.TILE}
          columns={2}
          options={SCOPE_OPTIONS}
        />

        {/* Category Select Grid */}
        <SelectableGroup<ActivityCategory>
          {...form.getField('category')}
          label="Category"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          variant={SelectableItemVariant.CARD}
          columns={scope === PlanScope.HOME ? 3 : 4}
          options={CATEGORY_OPTIONS_BY_SCOPE[scope]}
        />

        {/* Activity Title Input with UI InputField */}
        <Stack sm>
          <InputField
            {...form.getField('title')}
            label="What's the plan?"
            type="text"
            placeholder="e.g. Late-night ramen run or movie marathon"
          />

          {/* Similar Plan Detected Notice (Unified Collapsed/Expanded) */}
          <MatchingPlanNotice
            titleStore={form.getFieldStore('title')}
            venueStore={form.getFieldStore('venueOrPlace')}
            scope={scope}
            disabled={isDisabled}
            onAdoptingChange={actionAdoptingChange}
            onAdoptSuccess={onClose}
            onError={actionMatchingError}
          />
        </Stack>

        {/* Venue Autocomplete or Home Nook */}
        {scope === PlanScope.HOME ? (
          <HomeNookPicker
            {...form.getField('venueOrPlace')}
          />
        ) : (
          <VenuePickerWithMap
            {...form.getField('venueOrPlace')}
            coordsStore={form.getFieldStore('coords')}
            categoryStore={form.getFieldStore('category')}
            onSelectVenue={actionSelectVenue}
          />
        )}

        {/* Time Slot & Vibe Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Time Slot Selector via Select primitive */}
          <Select<TimeSlot>
            {...form.getField('timeSlot')}
            label="Time Slot"
            labelVariant={LabelVariant.UPPERCASE_MUTED}
            leftIcon={<Icon icon={Clock} size={IconSize.MD} tone={IconTone.MUTED} />}
            options={TIME_SLOT_OPTIONS}
          />

          {/* Vibe Selector via SelectableGroup */}
          <SelectableGroup<ActivityVibe>
            {...form.getField('vibe')}
            label="Vibe"
            labelVariant={LabelVariant.UPPERCASE_MUTED}
            variant={SelectableItemVariant.CHIP}
            options={VIBE_OPTIONS}
          />
        </div>

        {/* Posting Identity & Alias Toggle */}
        <PlanIdentityAttribution
          {...form.getField('useAlias')}
          user={user}
        />
      </Form>
    </Modal>
  );
}
