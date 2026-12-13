import { describe, expect, it } from 'vitest';
import { VerificationPurpose } from '#shared/types';
import { loginWithCodeSchema, resetPasswordSchema, sendVerificationCodeRequestSchema } from '#shared/schemas/auth';

describe('auth email-code and password-reset schemas', () => {
  it('accepts LOGIN_CODE and RESET_PASSWORD purposes on sendVerificationCode', () => {
    expect(
      sendVerificationCodeRequestSchema.parse({
        email: '  OWL@Example.COM ',
        purpose: VerificationPurpose.LOGIN_CODE,
      }),
    ).toEqual({
      email: 'owl@example.com',
      purpose: VerificationPurpose.LOGIN_CODE,
    });

    expect(
      sendVerificationCodeRequestSchema.parse({
        email: 'owl@example.com',
        purpose: VerificationPurpose.RESET_PASSWORD,
      }),
    ).toEqual({
      email: 'owl@example.com',
      purpose: VerificationPurpose.RESET_PASSWORD,
    });
  });

  it('validates and normalizes loginWithCodeSchema', () => {
    expect(
      loginWithCodeSchema.parse({
        email: '  Owl@Example.com ',
        verificationCode: ' 123456 ',
      }),
    ).toEqual({
      email: 'owl@example.com',
      verificationCode: '123456',
    });

    expect(
      loginWithCodeSchema.safeParse({
        email: 'owl@example.com',
        verificationCode: '12345',
      }).success,
    ).toBe(false);
  });

  it('validates resetPasswordSchema password strength and 6-digit code', () => {
    expect(
      resetPasswordSchema.safeParse({
        email: 'owl@example.com',
        verificationCode: '654321',
        newPassword: 'weak',
      }).success,
    ).toBe(false);

    expect(
      resetPasswordSchema.parse({
        email: '  Owl@Example.com ',
        verificationCode: ' 654321 ',
        newPassword: 'StrongPassword1!',
      }),
    ).toEqual({
      email: 'owl@example.com',
      verificationCode: '654321',
      newPassword: 'StrongPassword1!',
    });
  });
});
