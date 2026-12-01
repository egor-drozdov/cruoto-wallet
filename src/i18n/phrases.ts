import type { LocaleCode } from './index';
import { ruPhrases } from './phrases.ru';
import { ukPhrases } from './phrases.uk';
import { esPhrases } from './phrases.es';
import { dePhrases } from './phrases.de';
import { frPhrases } from './phrases.fr';
import { thPhrases } from './phrases.th';

/**
 * English phrase -> translation, per language. Used by L() in index.ts for small UI labels.
 * src/i18n/phrases.test.ts checks that every L('...') phrase in the code exists in every language.
 */
export const PHRASES: Partial<Record<LocaleCode, Record<string, string>>> = {
  ru: ruPhrases,
  uk: ukPhrases,
  es: esPhrases,
  de: dePhrases,
  fr: frPhrases,
  th: thPhrases,
};
