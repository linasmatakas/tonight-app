import React from 'react';
import { Sparkles, MapPin } from 'lucide-react';
import { VenueSuggestion, SelectableItemVariant, IconSize, IconTone } from '#shared/types';
import { SelectableGroup, Stack, Row, Icon } from '#shared/ui';

export interface VenueCuratedChipsProps {
  city: string;
  curatedSuggestions: VenueSuggestion[];
  selectedName: string;
  onSelectCurated: (item: VenueSuggestion) => void;
  disabled?: boolean;
}

export function VenueCuratedChips({
  city,
  curatedSuggestions,
  selectedName,
  onSelectCurated,
  disabled = false,
}: VenueCuratedChipsProps) {
  if (curatedSuggestions.length === 0) {
    return <></>;
  }

  const options = curatedSuggestions.map((item) => ({
    value: item.name,
    icon: <Icon icon={MapPin} size={IconSize.XS} tone={IconTone.DANGER} />,
    label: (
      <Row xs>
        <span>{item.name}</span>
        <span className="text-caption">({item.neighborhood})</span>
      </Row>
    ),
    accentColor: 'bg-accent-surface text-accent-content border-line-focus font-medium',
  }));

  const actionChange = (name: string) => {
    const found = curatedSuggestions.find((s) => s.name === name);
    if (found) {
      onSelectCurated(found);
    }
  };

  return (
    <Stack xs>
      <Row xs>
        <Icon icon={Sparkles} size={IconSize.XS} tone={IconTone.WARNING} />
        <span className="text-caption">Popular spots in {city}:</span>
      </Row>
      <SelectableGroup
        variant={SelectableItemVariant.CHIP}
        options={options}
        value={selectedName}
        onChange={actionChange}
        disabled={disabled}
      />
    </Stack>
  );
}
