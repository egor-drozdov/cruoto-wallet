import { describe, expect, it } from 'vitest';
import { PHRASES } from './phrases';
const sources = import.meta.glob(['../**/*.tsx', '../**/*.ts', '!../**/*.test.*', '!../i18n/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** Phrases that are the same in every language (product names, codes). */
const SAME_EVERYWHERE = new Set(['DELETE', 'Fragment Hub', 'canyon bright orbit velvet...']);

describe('L() phrases', () => {
  const used = new Set<string>();
  for (const src of Object.values(sources)) {
    for (const m of src.matchAll(/\bL\(\s*'((?:[^'\\]|\\.)*)'/g)) used.add(m[1].replace(/\\'/g, "'"));
  }

  it('finds phrases in the code', () => {
    expect(used.size).toBeGreaterThan(100);
  });

  for (const [lang, dict] of Object.entries(PHRASES)) {
    it(`${lang} translates every phrase used in the code`, () => {
      const missing = [...used].filter((p) => !SAME_EVERYWHERE.has(p) && !dict![p]);
      expect(missing, `${lang} is missing ${missing.length}: ${missing.slice(0, 8).join(' | ')}`).toEqual([]);
    });
  }
});
