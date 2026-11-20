import React, { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { z } from 'zod';
import {
  Form,
  FormErrorBanner,
  InputField,
  Select,
  SelectableGroup,
  Toggle,
  Button,
  Badge,
} from '#shared/ui';
import { useAppForm } from '#shared/hooks/ui';
import {
  ButtonVariant,
  ButtonSize,
  BadgeVariant,
  SelectableItemVariant,
} from '#shared/types';
import type { DocVariantItem } from '../storybookDocs';
import { playForm } from './Form.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

const planFormSchema = z.object({
  title: z
    .string()
    .min(3, 'Title must be at least 3 characters')
    .max(35, 'Title cannot exceed 35 characters'),
  city: z.string().min(1, 'Please select a city'),
  vibe: z.string().min(1, 'Select a vibe'),
  isAnonymous: z.boolean(),
});

type PlanFormValues = z.infer<typeof planFormSchema>;

const FormHarnessDemo: React.FC<{ bannerError?: string }> = ({ bannerError }) => {
  const [submittedPayload, setSubmittedPayload] = useState<PlanFormValues | undefined>(undefined);

  const form = useAppForm({
    schema: planFormSchema,
    defaultValues: {
      title: 'Late Night Vinyl & Matcha',
      city: 'tokyo',
      vibe: 'chill',
      isAnonymous: false,
    },
  });

  const isDirty = form.useDirty();

  const actionSubmitForm = form.handleSubmit((validData) => {
    setSubmittedPayload(validData);
  });

  const actionResetForm = () => {
    form.reset();
    setSubmittedPayload(undefined);
  };

  return (
    <div className="max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
      <Form onSubmit={actionSubmitForm}>
        <FormErrorBanner message={bannerError} />

        <InputField
          {...form.getField('title')}
          label="Evening Plan Title"
          placeholder="What is the move tonight?"
          hint="maxLength={35} and required={true} are auto-derived from the Zod schema."
        />

        <Select
          {...form.getField('city')}
          label="City"
          options={[
            { value: 'nyc', label: 'New York City' },
            { value: 'tokyo', label: 'Tokyo' },
            { value: 'london', label: 'London' },
          ]}
        />

        <SelectableGroup
          {...form.getField('vibe')}
          label="Vibe"
          variant={SelectableItemVariant.CHIP}
          options={[
            { value: 'chill', label: 'Chill & Low-Key' },
            { value: 'social', label: 'High Energy' },
            { value: 'creative', label: 'Creative Session' },
          ]}
        />

        <Toggle
          {...form.getField('isAnonymous')}
          label="Host Anonymously"
          hint="Mask your identity on the public board."
        />

        <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80">
          <Button
            type="button"
            variant={ButtonVariant.GHOST}
            size={ButtonSize.SM}
            onClick={actionResetForm}
          >
            Reset
          </Button>
          <Button
            type="submit"
            variant={ButtonVariant.PRIMARY}
            size={ButtonSize.SM}
            isLoading={form.isSubmitting}
          >
            {isDirty ? 'Publish Changes' : 'Publish Plan'}
          </Button>
        </div>
      </Form>

      {submittedPayload ? (
        <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-3 flex items-center justify-between gap-2">
          <code className="text-[11px] text-emerald-300 truncate">
            {JSON.stringify(submittedPayload)}
          </code>
          <Badge variant={BadgeVariant.SUCCESS}>Validated</Badge>
        </div>
      ) : undefined}
    </div>
  );
};

const FORM_HARNESS_SNIPPET = `const form = useAppForm({
  schema: planFormSchema,
  defaultValues: {
    title: 'Late Night Vinyl & Matcha',
    city: 'tokyo',
    vibe: 'chill',
    isAnonymous: false,
  },
});

const isDirty = form.useDirty();
const actionSubmitForm = form.handleSubmit((validData) => setSubmittedPayload(validData));
const actionResetForm = () => form.reset();

return (
  <Form onSubmit={actionSubmitForm}>
    <InputField
      {...form.getField('title')}
      label="Evening Plan Title"
      placeholder="What is the move tonight?"
      hint="maxLength={35} and required={true} are auto-derived from the Zod schema."
    />
    <Select
      {...form.getField('city')}
      label="City"
      options={[
        { value: 'nyc', label: 'New York City' },
        { value: 'tokyo', label: 'Tokyo' },
        { value: 'london', label: 'London' },
      ]}
    />
    <SelectableGroup
      {...form.getField('vibe')}
      label="Vibe"
      variant={SelectableItemVariant.CHIP}
      options={[
        { value: 'chill', label: 'Chill & Low-Key' },
        { value: 'social', label: 'High Energy' },
        { value: 'creative', label: 'Creative Session' },
      ]}
    />
    <Toggle
      {...form.getField('isAnonymous')}
      label="Host Anonymously"
      hint="Mask your identity on the public board."
    />
    <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80">
      <Button
        type="button"
        variant={ButtonVariant.GHOST}
        size={ButtonSize.SM}
        onClick={actionResetForm}
      >
        Reset
      </Button>
      <Button
        type="submit"
        variant={ButtonVariant.PRIMARY}
        size={ButtonSize.SM}
        isLoading={form.isSubmitting}
      >
        {isDirty ? 'Publish Changes' : 'Publish Plan'}
      </Button>
    </div>
  </Form>
);`;

const cascadingSchema = z.object({
  city: z.string().min(1, 'Select a city'),
  neighborhood: z.string().min(1, 'Select a neighborhood'),
});

const NEIGHBORHOODS_BY_CITY: Record<string, { value: string; label: string }[]> = {
  tokyo: [
    { value: 'shibuya', label: 'Shibuya' },
    { value: 'ebisu', label: 'Ebisu' },
  ],
  nyc: [
    { value: 'soho', label: 'SoHo' },
    { value: 'williamsburg', label: 'Williamsburg' },
  ],
};

const CascadingResetDemo: React.FC = () => {
  const form = useAppForm({
    schema: cascadingSchema,
    defaultValues: {
      city: 'tokyo',
      neighborhood: 'ebisu',
    },
  });

  const selectedCity = form.useFieldValue('city') ?? 'tokyo';
  const neighborhoodOptions = NEIGHBORHOODS_BY_CITY[selectedCity] ?? [];

  const actionCityChange = () => {
    form.resetDependentFields({ neighborhood: '' });
  };

  const actionSubmitCascadingForm = form.handleSubmit(() => undefined);

  return (
    <div className="max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
      <Form onSubmit={actionSubmitCascadingForm}>
        <Select
          {...form.getField('city', { onCustomChange: actionCityChange })}
          label="Metropolitan Hub"
          options={[
            { value: 'tokyo', label: 'Tokyo' },
            { value: 'nyc', label: 'New York City' },
          ]}
          hint="Switching city automatically clears the dependent neighborhood field."
        />
        <Select
          {...form.getField('neighborhood')}
          label="Neighborhood"
          placeholder="Select a neighborhood..."
          options={neighborhoodOptions}
        />
      </Form>
    </div>
  );
};

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const formVariants: DocVariantItem[] = [
  {
    title: 'Schema-Driven Form with Isolated Field Stores',
    description:
      'Spreading `{...form.getField(\'fieldName\')}` wires each control to its own `FormFieldStore` so typing never re-renders the parent form.',
    render: () => <FormHarnessDemo />,
    code: FORM_HARNESS_SNIPPET,
  },
  {
    title: 'Cascading Field Resets (onCustomChange & resetDependentFields)',
    description:
      'Pass `onCustomChange` to `form.getField()` paired with `form.resetDependentFields({ ... })` to clear dependent values, touched states, and errors when a parent field changes.',
    render: () => <CascadingResetDemo />,
    code: `const selectedCity = form.useFieldValue('city') ?? 'tokyo';

const actionCityChange = () => {
  form.resetDependentFields({ neighborhood: '' });
};

return (
  <Form onSubmit={actionSubmitForm}>
    <Select
      {...form.getField('city', { onCustomChange: actionCityChange })}
      label="Metropolitan Hub"
      options={[
        { value: 'tokyo', label: 'Tokyo' },
        { value: 'nyc', label: 'New York City' },
      ]}
    />
    <Select
      {...form.getField('neighborhood')}
      label="Neighborhood"
      placeholder="Select a neighborhood..."
      options={NEIGHBORHOODS_BY_CITY[selectedCity] ?? []}
    />
  </Form>
);`,
  },
  {
    title: 'Server / Rate-Limit Error Banner State',
    description:
      'Pair `<Form>` with `<FormErrorBanner message={serverError} />` to announce top-level submission or rate-limit failures.',
    render: () => (
      <FormHarnessDemo bannerError="Rate limit reached: please wait 15 seconds before posting another plan." />
    ),
    code: `<Form onSubmit={actionSubmitForm}>
  <FormErrorBanner message="Rate limit reached: please wait 15 seconds before posting another plan." />
  <InputField
    {...form.getField('title')}
    label="Evening Plan Title"
    placeholder="What is the move tonight?"
    hint="maxLength={35} and required={true} are auto-derived from the Zod schema."
  />
  <Select
    {...form.getField('city')}
    label="City"
    options={[
      { value: 'nyc', label: 'New York City' },
      { value: 'tokyo', label: 'Tokyo' },
      { value: 'london', label: 'London' },
    ]}
  />
  <SelectableGroup
    {...form.getField('vibe')}
    label="Vibe"
    variant={SelectableItemVariant.CHIP}
    options={[
      { value: 'chill', label: 'Chill & Low-Key' },
      { value: 'social', label: 'High Energy' },
      { value: 'creative', label: 'Creative Session' },
    ]}
  />
  <Toggle
    {...form.getField('isAnonymous')}
    label="Host Anonymously"
    hint="Mask your identity on the public board."
  />
  <div className="flex items-center justify-between pt-2 border-t border-zinc-800/80">
    <Button
      type="button"
      variant={ButtonVariant.GHOST}
      size={ButtonSize.SM}
      onClick={actionResetForm}
    >
      Reset
    </Button>
    <Button
      type="submit"
      variant={ButtonVariant.PRIMARY}
      size={ButtonSize.SM}
      isLoading={form.isSubmitting}
    >
      {isDirty ? 'Publish Changes' : 'Publish Plan'}
    </Button>
  </div>
</Form>`,
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const meta: Meta<typeof Form> = {
  title: 'Forms/Form',
  component: Form,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: formVariants,
      source: {
        type: 'dynamic',
        transform: () => FORM_HARNESS_SNIPPET,
      },
    },
  },
  argTypes: {
    children: { control: false },
    onSubmit: { control: false },
  },
};

export default meta;
type Story = StoryObj<typeof Form>;

export const Playground: Story = {
  render: () => <FormHarnessDemo />,
  play: playForm,
};
