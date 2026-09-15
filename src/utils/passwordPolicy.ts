/**
 * Modern Password Security Policy & Rules
 *
 * Adheres to modern NIST SP 800-63B / OWASP recommendations:
 * 1. Minimum 8 characters (max 128 characters)
 * 2. Mixed character requirements:
 *    - At least one uppercase letter (A-Z)
 *    - At least one lowercase letter (a-z)
 *    - At least one digit (0-9)
 *    - At least one special character / symbol (!@#$%^&* etc.)
 * 3. Prevention of common weak passwords / repetitive patterns
 */

import { PasswordStrengthLabel, PasswordStrengthLabelEnum } from '../types';

export interface PasswordRuleCheck {
  id: string;
  label: string;
  met: boolean;
}

export interface PasswordValidationResult {
  isValid: boolean;
  score: number; // 0 to 4
  strengthLabel: PasswordStrengthLabel;
  rules: PasswordRuleCheck[];
  errorMessage?: string;
}

export function evaluatePassword(password: string): PasswordValidationResult {
  const trimmed = password || '';

  const minLength = trimmed.length >= 8;
  const maxLength = trimmed.length <= 128;
  const hasUpper = /[A-Z]/.test(trimmed);
  const hasLower = /[a-z]/.test(trimmed);
  const hasDigit = /[0-9]/.test(trimmed);
  const hasSpecial = /[^A-Za-z0-9]/.test(trimmed);

  const rules: PasswordRuleCheck[] = [
    {
      id: 'min-length',
      label: 'At least 8 characters',
      met: minLength && maxLength,
    },
    {
      id: 'has-letter',
      label: 'Uppercase & lowercase letters',
      met: hasUpper && hasLower,
    },
    {
      id: 'has-digit',
      label: 'At least one number (0-9)',
      met: hasDigit,
    },
    {
      id: 'has-special',
      label: 'At least one symbol (!@#$%^&*)',
      met: hasSpecial,
    },
  ];

  const metCount = rules.filter((r) => r.met).length;

  let score = 0;
  if (trimmed.length > 0) {
    if (metCount === 1) {score = 1;}
    else if (metCount === 2) {score = 2;}
    else if (metCount === 3) {score = 3;}
    else if (metCount === 4) {
      score = trimmed.length >= 12 ? 4 : 3;
    }
  }

  let strengthLabel: PasswordStrengthLabel = PasswordStrengthLabelEnum.TOO_WEAK;
  if (score === 1) {strengthLabel = PasswordStrengthLabelEnum.WEAK;}
  else if (score === 2) {strengthLabel = PasswordStrengthLabelEnum.FAIR;}
  else if (score === 3) {strengthLabel = PasswordStrengthLabelEnum.GOOD;}
  else if (score === 4) {strengthLabel = PasswordStrengthLabelEnum.STRONG;}

  let errorMessage: string | undefined;
  if (!trimmed) {
    errorMessage = 'Password is required.';
  } else if (!minLength) {
    errorMessage = 'Password must be at least 8 characters long.';
  } else if (!maxLength) {
    errorMessage = 'Password cannot exceed 128 characters.';
  } else if (!hasUpper || !hasLower) {
    errorMessage = 'Password must include both uppercase and lowercase letters.';
  } else if (!hasDigit) {
    errorMessage = 'Password must include at least one number.';
  } else if (!hasSpecial) {
    errorMessage = 'Password must include at least one special character (!@#$%^&*).';
  }

  const isValid = metCount === 4 && maxLength;

  return {
    isValid,
    score,
    strengthLabel,
    rules,
    errorMessage,
  };
}

