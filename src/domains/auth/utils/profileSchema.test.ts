import { describe, expect, it } from 'vitest';
import { updateProfileSchema } from '#shared/schemas/auth';

describe('updateProfileSchema displayName clearing', () => {
  it('preserves empty string when clearing displayName so the server clear path triggers', () => {
    const emptyRes = updateProfileSchema.safeParse({
      displayName: '',
      anonymousAlias: 'Neon Owl',
      useAlias: true,
    });
    expect(emptyRes.success).toBe(true);
    if (emptyRes.success) {
      expect(emptyRes.data.displayName).toBe('');
    }

    const whitespaceRes = updateProfileSchema.safeParse({
      displayName: '   ',
      anonymousAlias: 'Neon Owl',
      useAlias: true,
    });
    expect(whitespaceRes.success).toBe(true);
    if (whitespaceRes.success) {
      expect(whitespaceRes.data.displayName).toBe('');
    }
  });

  it('validates non-empty displayName length bounds and trims surrounding spaces', () => {
    const tooShort = updateProfileSchema.safeParse({
      displayName: 'A',
      anonymousAlias: 'Neon Owl',
      useAlias: false,
    });
    expect(tooShort.success).toBe(false);

    const valid = updateProfileSchema.safeParse({
      displayName: '  Alex Rivera  ',
      anonymousAlias: 'Neon Owl',
      useAlias: false,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.displayName).toBe('Alex Rivera');
    }
  });
});
