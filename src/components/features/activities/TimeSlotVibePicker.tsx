import React from 'react';
import { Clock } from 'lucide-react';
import {
  TimeSlot,
  TIME_SLOT_PRESETS,
  ActivityVibe,
  ACTIVITY_VIBES,
  SelectableItemVariant,
  LabelVariant,
} from '#shared/types';
import { Label, SelectableGroup } from '#shared/ui';

export interface TimeSlotVibePickerProps {
  timeSlot?: TimeSlot;
  onChangeTimeSlot: (val?: TimeSlot) => void;
  vibe: ActivityVibe;
  onChangeVibe: (vibe: ActivityVibe) => void;
}

export function TimeSlotVibePicker({
  timeSlot,
  onChangeTimeSlot,
  vibe,
  onChangeVibe,
}: TimeSlotVibePickerProps) {
  const timeSelectId = React.useId();

  const actionChangeTimeSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value as TimeSlot;
    onChangeTimeSlot(val === TimeSlot.ANYTIME ? undefined : val);
  };

  const vibeOptions = ACTIVITY_VIBES.map((v) => ({
    value: v,
    label: <span className="capitalize">{v}</span>,
  }));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {/* Time Slot Selector */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <Label htmlFor={timeSelectId} variant={LabelVariant.UPPERCASE_MUTED}>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3 text-zinc-400" />
              Time Slot
            </span>
          </Label>
          <span className="text-[10px] text-zinc-500 font-normal">Optional</span>
        </div>
        <select
          id={timeSelectId}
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

      {/* Vibe Chips Selector via SelectableGroup */}
      <SelectableGroup<ActivityVibe>
        label="Vibe"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        variant={SelectableItemVariant.CHIP}
        options={vibeOptions}
        value={vibe}
        onChange={onChangeVibe}
      />
    </div>
  );
};
