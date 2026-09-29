import React from 'react';
import { Sparkles, MapPin } from 'lucide-react';
import { VenueSuggestion } from '../../../types';
import { SelectableItem } from '../../ui';

export interface VenueCuratedChipsProps {
  city: string;
  curatedSuggestions: VenueSuggestion[];
  selectedName: string;
  onSelectCurated: (item: VenueSuggestion) => void;
}

export const VenueCuratedChips: React.FC<VenueCuratedChipsProps> = ({
  city,
  curatedSuggestions,
  selectedName,
  onSelectCurated,
}) => {
  const actionSelectCurated = (item: VenueSuggestion) => () => {
    onSelectCurated(item);
  };

  if (curatedSuggestions.length === 0) {
    return <></>;
  }

  return (
    <div className="space-y-1">
      <div className="text-[10px] text-zinc-400 flex items-center justify-between">
        <span className="flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-amber-400" />
          <span>Popular spots in {city}:</span>
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {curatedSuggestions.map((item) => (
          <SelectableItem
            key={item.id}
            variant="chip"
            isSelected={selectedName === item.name}
            onClick={actionSelectCurated(item)}
            icon={<MapPin className="h-3 w-3 text-rose-400" />}
            label={
              <span className="flex items-center gap-1">
                <span>{item.name}</span>
                <span className="text-zinc-500 text-[10px]">({item.neighborhood})</span>
              </span>
            }
            accentColor="bg-violet-600/30 text-violet-200 border border-violet-500 font-medium"
            className="text-[11px]"
          />
        ))}
      </div>
    </div>
  );
};
