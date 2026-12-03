import { describe, expect, it } from 'vitest';
import en from './en.json';
import ru from './ru.json';
import { LEGAL_VERSION } from './version';

describe('legal version', () => {
  it('matches the documents (update src/legal/version.ts after editing them)', () => {
    expect(LEGAL_VERSION).toBe(en.version);
    expect(ru.version).toBe(en.version);
  });
});
