import React from 'react';
import { BaseFormFieldWrapperProps, FormFieldA11y } from './types';
import { Label } from './Label';
import { FieldError } from './FieldError';
import { LabelAsTag, FormFieldLayout } from '../../../types';

export interface FormFieldWrapperProps extends BaseFormFieldWrapperProps {
  children: React.ReactNode;
  fieldA11y: FormFieldA11y;
  layout?: FormFieldLayout;
}

/**
 * Reusable layout wrapper providing canonical labeling, hints, and error messaging
 * across all form controls (input, toggle, autocomplete, segmented control).
 */
export function FormFieldWrapper({
  id,
  label,
  labelVariant,
  labelSize,
  labelExtra,
  labelOptional,
  labelAs = LabelAsTag.LABEL,
  labelId,
  hint,
  error,
  touched,
  wrapperClassName = '',
  layout = FormFieldLayout.VERTICAL,
  fieldA11y,
  children,
}: FormFieldWrapperProps): React.ReactElement {
  const isLabelElement = labelAs === LabelAsTag.LABEL;
  const resolvedLabelId = labelId || (!isLabelElement ? fieldA11y.labelId : undefined);

  const renderLabel = () =>
    label ? (
      <Label
        id={resolvedLabelId}
        htmlFor={isLabelElement ? id : undefined}
        as={labelAs}
        variant={labelVariant}
        size={labelSize}
        optional={labelOptional}
        className={layout === FormFieldLayout.HORIZONTAL ? 'block' : undefined}
      >
        {label}
      </Label>
    ) : undefined;

  const renderHint = () =>
    hint && !fieldA11y.hasError ? (
      <p
        id={fieldA11y.hintId}
        className={`text-[11px] text-zinc-400 leading-relaxed ${
          layout === FormFieldLayout.HORIZONTAL ? 'mt-0.5' : ''
        }`}
      >
        {hint}
      </p>
    ) : undefined;

  return (
    <div className={`space-y-1 ${wrapperClassName}`}>
      {layout === FormFieldLayout.HORIZONTAL ? (
        <div className="flex items-center justify-between gap-3">
          {(label || labelExtra || hint) && (
            <div className="min-w-0 flex-1">
              {renderLabel()}
              {labelExtra}
              {renderHint()}
            </div>
          )}
          {children}
        </div>
      ) : (
        <>
          {(label || labelExtra) && (
            <div className="flex items-center justify-between">
              {renderLabel()}
              {labelExtra}
            </div>
          )}
          {children}
          {renderHint()}
        </>
      )}

      <FieldError id={fieldA11y.errorId} error={error} touched={touched} />
    </div>
  );
}
