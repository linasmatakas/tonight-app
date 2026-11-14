import React from 'react';
import { Sparkles, MapPin } from 'lucide-react';
import { VenueSuggestion, SelectableItemVariant } from '#shared/types';
import { SelectableGroup } from '#shared/ui';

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
    icon: <MapPin className="h-3 w-3 text-rose-400" />,
    label: (
      <span className="flex items-center gap-1">
        <span>{item.name}</span>
        <span className="text-zinc-500 text-[10px]">({item.neighborhood})</span>
      </span>
    ),
    accentColor: 'bg-violet-600/30 text-violet-200 border border-violet-500 font-medium',
  }));

  const actionChange = (name: string) => {
    const found = curatedSuggestions.find((s) => s.name === name);
    if (found) {
      onSelectCurated(found);
    }
  };

  return (
    <div className="space-y-1">
      <div className="text-[10px] text-zinc-400 flex items-center justify-between">
        <span className="flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-amber-400" />
          <span>Popular spots in {city}:</span>
        </span>
      </div>
      <SelectableGroup
        variant={SelectableItemVariant.CHIP}
        options={options}
        value={selectedName}
        onChange={actionChange}
        disabled={disabled}
        gridClassName="flex flex-wrap gap-1.5"
      />
    </div>
  );
};
