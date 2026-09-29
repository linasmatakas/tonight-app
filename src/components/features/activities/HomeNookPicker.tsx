import React from 'react';
import { Home } from 'lucide-react';
import { Label, SelectableItem, InputField } from '../../ui';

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

export const HomeNookPicker: React.FC<HomeNookPickerProps> = ({
  venueOrPlace,
  onChangeVenueOrPlace,
}) => {
  const actionToggleNook = (room: string) => () => {
    onChangeVenueOrPlace(venueOrPlace === room ? '' : room);
  };

  const actionChangeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChangeVenueOrPlace(e.target.value.slice(0, 24));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <Label htmlFor="activity-home-nook-input" variant="uppercase-muted">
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

      <div className="flex flex-wrap gap-1.5 mb-2">
        {COZY_NOOKS.map((room) => (
          <SelectableItem
            key={room}
            variant="chip"
            isSelected={venueOrPlace === room}
            onClick={actionToggleNook(room)}
            label={room}
            accentColor="border-amber-500/50 bg-amber-500/15 text-amber-300 font-semibold"
          />
        ))}
      </div>

      <InputField
        id="activity-home-nook-input"
        type="text"
        value={venueOrPlace}
        onChange={actionChangeInput}
        maxLength={24}
        placeholder="e.g. Living Room, Blanket Fort, Balcony"
        icon={<Home className="h-3.5 w-3.5 text-zinc-500" />}
      />
    </div>
  );
};
