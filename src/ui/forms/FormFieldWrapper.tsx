import React from 'react';
import { Label } from './Label';
import { FieldError } from './FieldError';
import { CharacterCount } from './CharacterCount';
import { Row } from '../layout/Row';
import {
  LabelAsTag,
  FormFieldLayout,
  JsDomAttr,
  type BaseFormFieldWrapperProps,
} from '#shared/types';
import { cn } from '#shared/utils/classNames';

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
  wrapperClassName,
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
      <Row between sm>
        {labelNode}
        {(labelExtra || charCountNode) && (
          <Row sm>
            {labelExtra}
            {charCountNode}
          </Row>
        )}
      </Row>
    ) : undefined;

  const hintNode =
    hint && !hasError ? (
      <p
        id={hintId}
        className={cn('text-body-muted leading-relaxed', isHorizontal && 'mt-0.5')}
      >
        {hint}
      </p>
    ) : undefined;

  return (
    <div
      {...{ [JsDomAttr.FIELD]: name }}
      className={cn('flex flex-col gap-field-feedback scroll-my-3', wrapperClassName)}
    >
      {isHorizontal ? (
        <Row between md>
          {(headerNode || hintNode) && (
            <div className="min-w-0 flex-1">
              {headerNode}
              {hintNode}
            </div>
          )}
          {children}
        </Row>
      ) : (
        <>
          {headerNode ? (
            <div className="flex flex-col gap-field-label">
              {headerNode}
              {children}
            </div>
          ) : (
            children
          )}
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
