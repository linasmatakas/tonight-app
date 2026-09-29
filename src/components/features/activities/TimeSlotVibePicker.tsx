import React from 'react';
import { Clock } from 'lucide-react';
import {
  TimeSlot,
  TIME_SLOT_PRESETS,
  ActivityVibe,
  ACTIVITY_VIBES,
} from '../../../types';
import { Label, SelectableItem } from '../../ui';

export interface TimeSlotVibePickerProps {
  timeSlot?: TimeSlot;
  onChangeTimeSlot: (val?: TimeSlot) => void;
  vibe: ActivityVibe;
  onChangeVibe: (vibe: ActivityVibe) => void;
}

export const TimeSlotVibePicker: React.FC<TimeSlotVibePickerProps> = ({
  timeSlot,
  onChangeTimeSlot,
  vibe,
  onChangeVibe,
}) => {
  const actionChangeTimeSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as TimeSlot;
    onChangeTimeSlot(val === TimeSlot.ANYTIME ? undefined : val);
  };

  const actionSelectVibe = (selectedVibe: ActivityVibe) => () => {
    onChangeVibe(selectedVibe);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {/* Time Slot Selector */}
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
          value={timeSlot || TimeSlot.ANYTIME}
          onChange={actionChangeTimeSelect}
          className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs text-zinc-100 cursor-pointer focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
        >
          <option value={TimeSlot.ANYTIME} className="bg-zinc-900 text-zinc-400">
            Anytime / Flexible (No specific time)
          </option>
          {TIME_SLOT_PRESETS.filter((t) => t !== TimeSlot.ANYTIME).map((t) => (
            <option key={t} value={t} className="bg-zinc-900 text-zinc-100">
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Vibe Chips Selector */}
      <div>
        <Label variant="uppercase-muted" className="mb-1">
          Vibe
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {ACTIVITY_VIBES.map((v) => (
            <SelectableItem
              key={v}
              variant="chip"
              isSelected={vibe === v}
              onClick={actionSelectVibe(v)}
              label={v}
              className="capitalize"
            />
          ))}
        </div>
      </div>
    </div>
  );
};
