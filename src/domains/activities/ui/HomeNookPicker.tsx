import React from 'react';
import { Home } from 'lucide-react';
import { SelectableItemVariant, LabelVariant, IconSize, IconTone, type FormFieldBindingProps } from '#shared/types';
import { SelectableGroup, InputField, Stack, Icon } from '#shared/ui';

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
  accentColor: 'border-warning-line bg-warning-surface text-warning-content font-semibold',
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
    <Stack sm>
      <InputField
        {...props}
        label="Cozy Space / Nook"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        type="text"
        onChange={actionChangeInput}
        placeholder="e.g. Living Room, Blanket Fort, Balcony"
        leftElement={<Icon icon={Home} size={IconSize.MD} tone={IconTone.MUTED} />}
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
      />
    </Stack>
  );
}
