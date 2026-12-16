import React, { useState } from 'react';
import { MoonStar, Clock, Lock, Pencil } from 'lucide-react';
import { useAppForm } from '#shared/hooks/ui';
import { useAuth } from '#domains/auth';
import { useActivityActions } from './useActivityActions';
import {
  ActivityCategory,
  TimeSlot,
  TIME_SLOT_PRESETS,
  ActivityVibe,
  ACTIVITY_VIBES,
  PlanScope,
  LocationKind,
  AddModalInitialData,
  BaseModalProps,
  Coordinates,
  ModalMaxWidth,
  BadgeVariant,
  BadgeSize,
  ButtonVariant,
  ButtonSize,
  SelectableItemVariant,
  LabelVariant,
  LayoutJustify,
  IconSize,
  IconTone,
  NoticeVariant,
} from '#shared/types';
import { resolveCategoryForScope } from '#shared/data/categories';
import { createActivityFormSchema } from '#shared/schemas/activities';
import { buildAddActivityRequest, resolveActivityModalState } from '../utils/activityForm';
import { VenuePickerWithMap, useSelectedCity } from '#domains/places';
import {
  Badge,
  Modal,
  Notice,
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
import { buildCategoryOptionsForScope, PLAN_SCOPE_OPTIONS } from './scopeOptions';
import { MatchingPlanNotice } from './MatchingPlanNotice';
import { HomeNookPicker } from './HomeNookPicker';
import { PlanIdentityAttribution } from './PlanIdentityAttribution';

const ADD_ACTIVITY_FORM_ID = 'add-activity-form';

const VIBE_LABELS: Record<ActivityVibe, string> = {
  [ActivityVibe.CHILL]: 'Chill',
  [ActivityVibe.SOCIAL]: 'Social',
  [ActivityVibe.ENERGETIC]: 'Energetic',
  [ActivityVibe.ROMANTIC]: 'Romantic',
  [ActivityVibe.SOLO]: 'Solo',
};

const VIBE_OPTIONS: SelectableOption<ActivityVibe>[] = ACTIVITY_VIBES.map((value) => ({
  value,
  label: VIBE_LABELS[value],
}));

const CATEGORY_OPTIONS_BY_SCOPE: Record<PlanScope, SelectableOption<ActivityCategory>[]> = {
  [PlanScope.HOME]: buildCategoryOptionsForScope(PlanScope.HOME),
  [PlanScope.CITY]: buildCategoryOptionsForScope(PlanScope.CITY),
};

const TIME_SLOT_OPTIONS: SelectOption<TimeSlot>[] = [
  {
    value: TimeSlot.ANYTIME,
    label: 'Anytime / Flexible',
    sublabel: 'No specific time',
  },
  ...TIME_SLOT_PRESETS.filter((t) => t !== TimeSlot.ANYTIME).map((value) => ({
    value,
    label: value,
  })),
];

export type AddActivityModalProps = BaseModalProps<AddModalInitialData>;

export function AddActivityModal({ isOpen, onClose, payload, onExitComplete }: AddActivityModalProps) {
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const { runAddActivity, runUpdateActivity } = useActivityActions();
  const user = useAuth((s) => s.user);
  const location = user?.location ?? selectedCity;

  const [isAdoptingPlan, setIsAdoptingPlan] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | undefined>(undefined);

  const { editActivityId, targetSlot, defaultValues } = resolveActivityModalState(payload, user);
  const isEditMode = editActivityId !== undefined;

  const form = useAppForm({
    schema: createActivityFormSchema,
    defaultValues,
    disabled: isAdoptingPlan,
  });

  const { isSubmitting, isDisabled } = form;
  const scope = form.useFieldValue('scope');

  // Cascading resets when plan scope switches between At Home and City
  const actionPlanScopeChange = (newScope: PlanScope) => {
    setErrorMsg(undefined);
    form.resetDependentFields({
      category: resolveCategoryForScope(undefined, newScope),
      venueOrPlace: '',
      venueAddress: '',
      locationKind: undefined,
      coords: undefined,
    });
  };

  const actionSubmit = form.handleSubmit(async (data) => {
    setErrorMsg(undefined);

    const requestBody = buildAddActivityRequest(data);
    const res =
      editActivityId !== undefined
        ? await runUpdateActivity(editActivityId, requestBody)
        : await runAddActivity({
            ...requestBody,
            slot: targetSlot,
          });

    if (res.ok) {
      onClose();
      return;
    }

    setErrorMsg(res.error || 'Failed to save tonight plan.');
  });

  const actionSelectVenue = (selectedAddr?: string, selectedCoords?: Coordinates, selectedKind?: LocationKind) => {
    form.setValue('venueAddress', selectedAddr ?? '');
    form.setValue('coords', selectedCoords);
    form.setValue('locationKind', selectedKind);
  };

  const actionAdoptingChange = (adopting: boolean) => {
    setIsAdoptingPlan(adopting);
  };

  const actionMatchingError = (message?: string) => {
    setErrorMsg(message);
  };

  let submitLabel = 'Lock in Tonight’s Plan';
  if (isEditMode) {
    submitLabel = isSubmitting ? 'Saving...' : 'Save Changes';
  } else if (isSubmitting) {
    submitLabel = 'Locking in...';
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.LG}
      icon={<Icon icon={isEditMode ? Pencil : MoonStar} size={IconSize.LG} />}
      title={isEditMode ? 'Edit Tonight’s Plan' : 'What are you doing tonight?'}
      badge={
        targetSlot ? (
          <Badge variant={BadgeVariant.ACCENT} size={BadgeSize.XS}>
            Slot #{targetSlot}
          </Badge>
        ) : undefined
      }
      footer={
        <Row justify={LayoutJustify.END} fullWidth>
          <Button
            type="submit"
            form={ADD_ACTIVITY_FORM_ID}
            variant={ButtonVariant.PRIMARY}
            size={ButtonSize.SM}
            disabled={isDisabled}
            isLoading={isSubmitting}
            leftIcon={<Icon icon={isEditMode ? Pencil : MoonStar} size={IconSize.SM} />}
          >
            {submitLabel}
          </Button>
        </Row>
      }
    >
      <Form id={ADD_ACTIVITY_FORM_ID} onSubmit={actionSubmit}>
        <FormErrorBanner message={errorMsg} />

        {/* Scope Selector: At Home vs Selected City (locked while editing) */}
        <SelectableGroup<PlanScope>
          {...form.getField('scope', {
            onCustomChange: actionPlanScopeChange,
          })}
          disabled={isDisabled || isEditMode}
          label="Where is this happening?"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          labelExtra={location ? <span className="text-caption font-medium">{location.city}</span> : undefined}
          variant={SelectableItemVariant.TILE}
          columns={2}
          options={PLAN_SCOPE_OPTIONS}
        />

        {/* Category Select Grid */}
        <SelectableGroup<ActivityCategory>
          {...form.getField('category')}
          label="Category"
          labelVariant={LabelVariant.UPPERCASE_MUTED}
          variant={SelectableItemVariant.CARD}
          columns={4}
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
          {!isEditMode && (
            <MatchingPlanNotice
              titleStore={form.getFieldStore('title')}
              venueStore={form.getFieldStore('venueOrPlace')}
              scope={scope}
              city={location?.city}
              targetSlot={targetSlot}
              disabled={isDisabled}
              onAdoptingChange={actionAdoptingChange}
              onAdoptSuccess={onClose}
              onError={actionMatchingError}
            />
          )}
        </Stack>

        {/* Venue Autocomplete or Home Nook */}
        {scope === PlanScope.HOME && <HomeNookPicker {...form.getField('venueOrPlace')} />}
        {scope !== PlanScope.HOME && location && (
          <VenuePickerWithMap
            {...form.getField('venueOrPlace')}
            location={location}
            coordsStore={form.getFieldStore('coords')}
            initialLocationKind={defaultValues.locationKind}
            allowCitySwitch={!isEditMode}
            onSelectVenue={actionSelectVenue}
          />
        )}

        {/* Time Slot & Vibe Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-form">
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
        <PlanIdentityAttribution {...form.getField('useAlias')} user={user} />

        {/* Solo-only editability notice */}
        <Notice
          variant={NoticeVariant.INFO}
          compact
          icon={<Icon icon={Lock} size={IconSize.SM} tone={IconTone.ACCENT} className="mt-0.5" />}
        >
          Details stay editable while it’s just you — they lock automatically once someone else joins.
        </Notice>
      </Form>
    </Modal>
  );
}
