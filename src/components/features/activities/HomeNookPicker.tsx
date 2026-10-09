import React from 'react';
import { Home } from 'lucide-react';
import { SelectableItemVariant, LabelVariant } from '#shared/types';
import { Label, SelectableGroup, InputField } from '#shared/ui';

export interface HomeNookPickerProps {
  venueOrPlace: string;
  onChangeVenueOrPlace: (val: string) => void;
}

const COZY_NOOKS = [
  'Living Room Fort',
  'Reading Nook',
  'Home Kitchen',
  'Bed with Pillows',
  'Balcony / Porch',
];

export function HomeNookPicker({
  venueOrPlace,
  onChangeVenueOrPlace,
}: HomeNookPickerProps) {
  const nookInputId = React.useId();

  const actionChangeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChangeVenueOrPlace(e.target.value.slice(0, 24));
  };

  const actionSelectNook = (val?: string) => {
    onChangeVenueOrPlace(val ?? '');
  };

  const nookOptions = COZY_NOOKS.map((room) => ({
    value: room,
    label: room,
    accentColor: 'border-amber-500/50 bg-amber-500/15 text-amber-300 font-semibold',
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <Label htmlFor={nookInputId} variant={LabelVariant.UPPERCASE_MUTED}>
          Cozy Space / Nook
        </Label>
        {venueOrPlace.length >= 20 ? (
          <span
            className={`text-[11px] font-mono transition-colors ${
              venueOrPlace.length >= 24 ? 'text-rose-400 font-semibold' : 'text-amber-400'
            }`}
          >
            {venueOrPlace.length}/24
          </span>
        ) : (
          <span className="text-[10px] text-zinc-500 font-normal">Optional</span>
        )}
      </div>

      <SelectableGroup
        aria-label="Suggested cozy spaces"
        variant={SelectableItemVariant.CHIP}
        options={nookOptions}
        value={venueOrPlace}
        onChange={actionSelectNook}
        allowDeselect
        gridClassName="flex flex-wrap gap-1.5 mb-2"
      />

      <InputField
        id={nookInputId}
        type="text"
        value={venueOrPlace}
        onChange={actionChangeInput}
        maxLength={24}
        placeholder="e.g. Living Room, Blanket Fort, Balcony"
        leftElement={<Home className="h-3.5 w-3.5 text-zinc-500" />}
      />
    </div>
  );
};
