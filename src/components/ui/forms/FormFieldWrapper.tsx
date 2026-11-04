import React from 'react';
import { Label } from './Label';
import { FieldError } from './FieldError';
import { CharacterCount } from './CharacterCount';
import {
  LabelAsTag,
  FormFieldLayout,
  JsDomAttr,
  type BaseFormFieldWrapperProps,
} from '#shared/types';

export interface FormFieldWrapperProps extends BaseFormFieldWrapperProps {
  children: React.ReactNode;
  layout?: FormFieldLayout;
}

/**
 * Reusable layout wrapper providing canonical labeling, hints, and error messaging
 * across all form controls (input, toggle, autocomplete, segmented control).
 */
export function FormFieldWrapper({
  id,
  name,
  label,
  labelVariant,
  labelSize,
  labelExtra,
  labelOptional,
  labelAs = LabelAsTag.LABEL,
  labelId,
  hint,
  hintId,
  error,
  errorId,
  hasError,
  maxLength,
  currentLength,
  wrapperClassName = 'space-y-1',
  layout = FormFieldLayout.VERTICAL,
  children,
}: FormFieldWrapperProps): React.ReactElement {
  const isLabelElement = labelAs === LabelAsTag.LABEL;
  const isHorizontal = layout === FormFieldLayout.HORIZONTAL;

  const charCountNode =
    label && maxLength !== undefined && currentLength !== undefined ? (
      <CharacterCount current={currentLength} max={maxLength} />
    ) : undefined;

  const labelNode = label ? (
    <Label
      id={labelId}
      htmlFor={isLabelElement ? id : undefined}
      as={labelAs}
      variant={labelVariant}
      size={labelSize}
      optional={labelOptional}
      className={isHorizontal ? 'block' : undefined}
    >
      {label}
    </Label>
  ) : undefined;

  const headerNode =
    labelNode || labelExtra || charCountNode ? (
      <div className="flex items-center justify-between gap-2">
        {labelNode}
        {(labelExtra || charCountNode) && (
          <div className="flex items-center gap-2">
            {labelExtra}
            {charCountNode}
          </div>
        )}
      </div>
    ) : undefined;

  const hintNode =
    hint && !hasError ? (
      <p
        id={hintId}
        className={`text-[11px] text-zinc-400 leading-relaxed ${
          isHorizontal ? 'mt-0.5' : ''
        }`}
      >
        {hint}
      </p>
    ) : undefined;

  return (
    <div
      {...{ [JsDomAttr.FIELD]: name }}
      className={`scroll-my-3 ${wrapperClassName}`}
    >
      {isHorizontal ? (
        <div className="flex items-center justify-between gap-3">
          {(headerNode || hintNode) && (
            <div className="min-w-0 flex-1">
              {headerNode}
              {hintNode}
            </div>
          )}
          {children}
        </div>
      ) : (
        <>
          {headerNode}
          {children}
          {hintNode}
        </>
      )}

      {hasError && (
        <FieldError
          id={errorId}
          error={error}
        />
      )}
    </div>
  );
}
