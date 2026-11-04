import React from 'react';
import { Home } from 'lucide-react';
import { SelectableItemVariant, LabelVariant, type FormFieldBindingProps } from '#shared/types';
import { SelectableGroup, InputField } from '#shared/ui';

export type HomeNookPickerProps = FormFieldBindingProps<string>;

const COZY_NOOKS = [
  'Living Room Fort',
  'Reading Nook',
  'Home Kitchen',
  'Bed with Pillows',
  'Balcony / Porch',
];

const NOOK_OPTIONS = COZY_NOOKS.map((room) => ({
  value: room,
  label: room,
  accentColor: 'border-amber-500/50 bg-amber-500/15 text-amber-300 font-semibold',
}));

export function HomeNookPicker(props: HomeNookPickerProps): React.ReactElement {
  const { onChange } = props;

  const actionChangeInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange?.(e.target.value);
  };

  const actionSelectNook = (val?: string) => {
    onChange?.(val ?? '');
  };

  return (
    <div className="space-y-2">
      <InputField
        {...props}
        label="Cozy Space / Nook"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        type="text"
        onChange={actionChangeInput}
        placeholder="e.g. Living Room, Blanket Fort, Balcony"
        leftElement={<Home className="h-3.5 w-3.5 text-zinc-500" />}
      />

      <SelectableGroup
        fieldStore={props.fieldStore}
        value={props.value}
        disabled={props.disabled}
        onBlur={props.onBlur}
        hasError={false}
        aria-label="Suggested cozy spaces"
        variant={SelectableItemVariant.CHIP}
        options={NOOK_OPTIONS}
        onChange={actionSelectNook}
        allowDeselect
        gridClassName="flex flex-wrap gap-1.5"
      />
    </div>
  );
}
