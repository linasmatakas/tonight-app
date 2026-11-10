import React, { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Search, MapPin } from 'lucide-react';
import { Autocomplete, type AutocompleteProps } from '#shared/ui';
import {
  SnippetBox,
  useStorybookForm,
  type DocVariantItem,
} from '../storybookDocs';
import { playAutocomplete } from './Autocomplete.play';

// ============================================================================
// Shared Story Harnesses & Fixtures
// ============================================================================

interface VenueSuggestion {
  id: string;
  name: string;
  neighborhood: string;
}

const VENUE_CATALOG: VenueSuggestion[] = [
  { id: 'v1', name: 'Bar Trench', neighborhood: 'Ebisu, Tokyo' },
  { id: 'v2', name: 'Blue Note Jazz Club', neighborhood: 'Greenwich Village, NYC' },
  { id: 'v3', name: 'Café de Flore', neighborhood: 'Saint-Germain, Paris' },
  { id: 'v4', name: 'Nightjar Speakeasy', neighborhood: 'Shoreditch, London' },
];

const getVenueKey = (item: VenueSuggestion) => item.id;
const getVenueDisplayValue = (item: VenueSuggestion) => item.name;

const renderVenueOption = (
  item: VenueSuggestion,
  _isHighlighted: boolean,
  isSelected: boolean
) => (
  <div className="flex items-center justify-between w-full">
    <div>
      <p className="text-xs font-medium text-zinc-100">{item.name}</p>
      <p className="text-[10px] text-zinc-400">{item.neighborhood}</p>
    </div>
    {isSelected ? (
      <span className="text-[10px] font-semibold text-violet-400">Selected</span>
    ) : undefined}
  </div>
);

const InteractiveAutocompletePreview: React.FC<Partial<AutocompleteProps<VenueSuggestion>>> = (
  args
) => {
  const { form, field, controlProps } = useStorybookForm(args, {
    defaultValue: '',
    requiredMessage: 'Please select a verified venue from the list.',
  });

  const query = form.useFieldValue('field') ?? '';
  const [selectedKey, setSelectedKey] = useState<string | undefined>(
    controlProps.selectedOptionKey
  );

  const filtered = useMemo(() => {
    const sourceOptions = controlProps.options ?? VENUE_CATALOG;
    const q = query.trim().toLowerCase();
    if (!q) {
      return sourceOptions;
    }
    return sourceOptions.filter(
      (item) =>
        item.name.toLowerCase().includes(q) || item.neighborhood.toLowerCase().includes(q)
    );
  }, [controlProps.options, query]);

  const actionInputChange = (next: string) => {
    field.onChange(next);
  };

  const actionSelectVenue = (venue: VenueSuggestion) => {
    field.onChange(venue.name);
    setSelectedKey(venue.id);
  };

  return (
    <Autocomplete
      {...field}
      {...controlProps}
      options={filtered}
      selectedOptionKey={selectedKey}
      onInputChange={actionInputChange}
      onSelect={actionSelectVenue}
      getKey={getVenueKey}
      getDisplayValue={getVenueDisplayValue}
      renderOption={renderVenueOption}
    />
  );
};
InteractiveAutocompletePreview.displayName = 'Autocomplete';

// ============================================================================
// Docs Variants (Component Examples & Variants)
// ============================================================================

const autocompleteVariants: DocVariantItem[] = [
  {
    title: 'Typeahead Combobox with Custom Option Renderer',
    description:
      'Focus or type into the input to open the portaled suggestion listbox with keyboard arrow navigation.',
    render: () => (
      <SnippetBox className="max-w-md">
        <InteractiveAutocompletePreview
          label="Venue Search"
          options={VENUE_CATALOG}
          placeholder="Search venues or neighborhoods..."
          headerLabel="Suggested Venues"
          hint="Click or focus the input to browse matching venues."
          required
          leftElement={<Search className="h-3.5 w-3.5 text-zinc-400" />}
          rightElement={<MapPin className="h-3.5 w-3.5 text-zinc-500" />}
        />
      </SnippetBox>
    ),
  },
  {
    title: 'Async Loading & Validation Error States',
    description:
      'Pass `isLoading` while querying remote suggestions to display a trailing spinner, or `error` to announce validation failures.',
    render: () => (
      <SnippetBox className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
        <InteractiveAutocompletePreview
          label="Remote Place Lookup"
          options={VENUE_CATALOG}
          value="Shibuya"
          isLoading
          leftElement={<Search className="h-3.5 w-3.5 text-zinc-400" />}
        />
        <InteractiveAutocompletePreview
          label="Required Venue"
          options={VENUE_CATALOG}
          error="Please select a verified venue from the list."
          required
        />
      </SnippetBox>
    ),
  },
];

// ============================================================================
// Playground & Storybook Meta
// ============================================================================

const playgroundArgs: Partial<AutocompleteProps<VenueSuggestion>> = {
  label: 'Venue Search',
  options: VENUE_CATALOG,
  placeholder: 'Search venues or neighborhoods...',
  headerLabel: 'Suggested Venues',
  hint: 'Click or focus the input to browse matching venues.',
  required: true,
  leftElement: <Search className="h-3.5 w-3.5 text-zinc-400" />,
  rightElement: <MapPin className="h-3.5 w-3.5 text-zinc-500" />,
};

const meta: Meta<typeof Autocomplete<VenueSuggestion>> = {
  title: 'Forms/Autocomplete',
  component: Autocomplete,
  tags: ['autodocs'],
  parameters: {
    docs: {
      variants: autocompleteVariants,
    },
  },
  argTypes: {
    options: { control: false },
    getKey: { control: false },
    getDisplayValue: { control: false },
    renderOption: { control: false },
    onInputChange: { control: false },
    onSelect: { control: false },
    onOpenChange: { control: false },
    leftElement: { control: false },
    rightElement: { control: false },
    emptyStateMessage: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<typeof Autocomplete<VenueSuggestion>>;

export const Playground: Story = {
  render: (args) => <InteractiveAutocompletePreview {...args} />,
  args: playgroundArgs,
  play: playAutocomplete,
};

