import { describe, expect, it } from 'vitest';
import { en } from './en';
import { ru } from './ru';
import { th } from './th';
import { de } from './de';
import { fr } from './fr';
import { uk } from './uk';
import { es } from './es';

const DICTS = { ru, th, de, fr, uk, es } as Record<string, Record<string, string>>;
const KEYS = Object.keys(en);

describe('translations', () => {
  for (const [code, dict] of Object.entries(DICTS)) {
    it(`${code} has every key of the English dictionary`, () => {
      const missing = KEYS.filter((k) => !dict[k]);
      expect(missing, `${code} is missing ${missing.length} keys: ${missing.slice(0, 12).join(', ')}`).toEqual([]);
    });

    it(`${code} keeps the same {placeholders} as English`, () => {
      const bad: string[] = [];
      for (const k of KEYS) {
        const a = (en as Record<string, string>)[k].match(/\{\w+\}/g)?.sort().join(',') ?? '';
        const b = dict[k]?.match(/\{\w+\}/g)?.sort().join(',') ?? '';
        if (dict[k] && a !== b) bad.push(k);
      }
      expect(bad).toEqual([]);
    });
  }
});
