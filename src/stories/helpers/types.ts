import type React from 'react';
import type {
  FormFieldBinding,
  UseAppFormReturn,
} from '#shared/types';

export interface DocVariantItem {
  title: string;
  description?: string | React.ReactNode;
  render: () => React.ReactNode;
  code?: string;
}

export interface StoryPlayContext {
  canvasElement: HTMLElement;
  step: (label: string, play: () => Promise<void> | void) => Promise<void> | void;
}

export type StoryArgTypes = Record<
  string,
  { control?: boolean | { labels?: Record<string, string> } }
>;

export interface StorybookFormControlArgs<TValue = unknown> {
  name?: string;
  value?: TValue;
  required?: boolean;
  maxLength?: number;
  onChange?: unknown;
  onBlur?: unknown;
  fieldStore?: unknown;
}

export interface UseStorybookFormOptions<TValue = string> {
  defaultValue?: TValue;
  requiredMessage?: string;
  maxLengthMessage?: (max: number) => string;
  isBoolean?: boolean;
}

export interface UseStorybookFormReturn<TProps, TValue = string> {
  form: UseAppFormReturn<{ field: TValue }>;
  field: FormFieldBinding<TValue>;
  controlProps: Omit<TProps, 'value' | 'onChange' | 'onBlur' | 'name' | 'fieldStore'>;
}
