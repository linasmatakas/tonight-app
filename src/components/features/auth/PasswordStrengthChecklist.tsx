import React from 'react';
import { Check, X } from 'lucide-react';
import { type FormFieldStore } from '#shared/types';
import { useFormFieldValue } from '#shared/hooks';
import { evaluatePassword } from '#shared/utils/passwordPolicy';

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
    if (score <= 1) {return 'text-rose-400';}
    if (score === 2) {return 'text-amber-400';}
    if (score === 3) {return 'text-emerald-400';}
    return 'text-violet-400';
  };

  const getStepBarColor = (score: number) => {
    if (score <= 1) {return 'bg-rose-500';}
    if (score === 2) {return 'bg-amber-500';}
    if (score === 3) {return 'bg-emerald-500';}
    return 'bg-violet-500';
  };

  return (
    <div className="mt-2.5 space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-xs">
      {/* Strength Indicator Header */}
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-zinc-400 font-medium">Password Strength:</span>
        <span className={`font-semibold ${getStrengthTextColor(passwordEval.score)}`}>
          {passwordEval.strengthLabel}
        </span>
      </div>

      {/* Strength Bar */}
      <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
        {[1, 2, 3, 4].map((step) => {
          const active = passwordEval.score >= step;
          const colorClass = active ? getStepBarColor(passwordEval.score) : 'bg-zinc-800';
          return (
            <div
              key={step}
              className={`h-full rounded-full transition-all duration-overlay ease-decelerate ${colorClass}`}
            />
          );
        })}
      </div>

      {/* Rules Checklist */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
        {passwordEval.rules.map((rule) => (
          <div
            key={rule.id}
            className={`flex items-center gap-1.5 transition-colors ${
              rule.met ? 'text-emerald-400 font-medium' : 'text-zinc-500'
            }`}
          >
            {rule.met ? (
              <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            ) : (
              <X className="h-3.5 w-3.5 text-zinc-600 shrink-0" />
            )}
            <span>{rule.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
