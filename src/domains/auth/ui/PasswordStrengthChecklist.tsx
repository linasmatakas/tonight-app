import React from 'react';
import { Check, X } from 'lucide-react';
import { CardVariant, IconSize, IconTone, type FormFieldStore } from '#shared/types';
import { useFormFieldValue } from '#shared/hooks/ui';
import { Card, Icon, Stack, Row } from '#shared/ui';
import { cn } from '#shared/utils/classNames';
import { evaluatePassword } from '../utils/passwordPolicy';

export interface PasswordStrengthChecklistProps {
  passwordStore: FormFieldStore<string>;
}

export function PasswordStrengthChecklist({ passwordStore }: PasswordStrengthChecklistProps) {
  const password = useFormFieldValue(passwordStore);
  if (!password) {
    return <></>;
  }

  const passwordEval = evaluatePassword(password);

  const getStrengthTextColor = (score: number) => {
    if (score <= 1) {
      return 'text-danger-content';
    }
    if (score === 2) {
      return 'text-warning-content';
    }
    if (score === 3) {
      return 'text-success-content';
    }
    return 'text-accent-content';
  };

  const getStepBarColor = (score: number) => {
    if (score <= 1) {
      return 'bg-danger-fill';
    }
    if (score === 2) {
      return 'bg-warning-fill';
    }
    if (score === 3) {
      return 'bg-success-fill';
    }
    return 'bg-accent-fill';
  };

  return (
    <Card variant={CardVariant.SUBTLE} compact className="text-body-small">
      <Stack sm>
        {/* Strength Indicator Header */}
        <Row between>
          <span className="text-content-muted font-medium">Password Strength:</span>
          <span className={cn('font-semibold', getStrengthTextColor(passwordEval.score))}>
            {passwordEval.strengthLabel}
          </span>
        </Row>

        {/* Strength Bar */}
        <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
          {[1, 2, 3, 4].map((step) => {
            const active = passwordEval.score >= step;
            const colorClass = active ? getStepBarColor(passwordEval.score) : 'bg-surface-tertiary';
            return (
              <div
                key={step}
                className={cn('h-full rounded-full transition-all duration-overlay ease-decelerate', colorClass)}
              />
            );
          })}
        </div>

        {/* Rules Checklist */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-micro">
          {passwordEval.rules.map((rule) => (
            <Row key={rule.id} xs>
              {rule.met ? (
                <Icon icon={Check} size={IconSize.SM} tone={IconTone.SUCCESS} />
              ) : (
                <Icon icon={X} size={IconSize.SM} tone={IconTone.MUTED} />
              )}
              <span
                className={cn(
                  'transition-colors',
                  rule.met ? 'text-success-content font-medium' : 'text-content-muted',
                )}
              >
                {rule.label}
              </span>
            </Row>
          ))}
        </div>
      </Stack>
    </Card>
  );
}
