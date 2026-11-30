import { en, type TranslationDict, type TranslationKey } from './en';
import { ru } from './ru';

export type LocaleCode = 'en' | 'ru';

export const AVAILABLE_LOCALES: { id: LocaleCode; label: string; short: string }[] = [
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'ru', label: 'Русский', short: 'RU' },
];

const DICTS: Record<LocaleCode, TranslationDict> = {
  en,
  ru,
};

let activeLocale: LocaleCode = 'en';

export function setLocale(locale: LocaleCode): void {
  activeLocale = locale;
}

export function getLocale(): LocaleCode {
  return activeLocale;
}

/**
 * Lightweight zero-dependency translation helper (D30).
 */
export function t(key: TranslationKey): string {
  return DICTS[activeLocale]?.[key] ?? en[key] ?? key;
}
