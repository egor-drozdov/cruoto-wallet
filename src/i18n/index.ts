import { en, type PartialDict, type TranslationDict, type TranslationKey } from './en';
import { ru } from './ru';
import { th } from './th';
import { de } from './de';
import { fr } from './fr';
import { uk } from './uk';
import { es } from './es';
import { PHRASES } from './phrases';

export type LocaleCode = 'en' | 'ru' | 'th' | 'de' | 'fr' | 'uk' | 'es';

export const AVAILABLE_LOCALES: { id: LocaleCode; label: string; short: string }[] = [
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'ru', label: 'Русский', short: 'RU' },
  { id: 'uk', label: 'Українська', short: 'UK' },
  { id: 'es', label: 'Español', short: 'ES' },
  { id: 'de', label: 'Deutsch', short: 'DE' },
  { id: 'fr', label: 'Français', short: 'FR' },
  { id: 'th', label: 'ไทย', short: 'TH' },
];

const DICTS: Record<LocaleCode, PartialDict> = {
  en,
  ru: ru as TranslationDict,
  th,
  de,
  fr,
  uk,
  es,
};

const LOCALE_IDS = AVAILABLE_LOCALES.map((l) => l.id) as string[];

export function isLocaleCode(value: unknown): value is LocaleCode {
  return typeof value === 'string' && LOCALE_IDS.includes(value);
}

/**
 * Picks the first-launch language from Telegram or the browser; falls back to English.
 */
export function detectInitialLocale(): LocaleCode {
  try {
    const tgLang = (
      window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { user?: { language_code?: string } } } } }
    ).Telegram?.WebApp?.initDataUnsafe?.user?.language_code;
    const candidates = [tgLang, ...(navigator.languages ?? []), navigator.language];
    for (const raw of candidates) {
      const short = raw?.toLowerCase().split('-')[0];
      if (isLocaleCode(short)) return short;
    }
  } catch {
    // ignore
  }
  return 'en';
}

let activeLocale: LocaleCode = 'en';

export function setLocale(locale: LocaleCode): void {
  activeLocale = locale;
}

export function getLocale(): LocaleCode {
  return activeLocale;
}

/**
 * Lightweight zero-dependency translation helper (D30).
 * Supports {name} placeholders and falls back to English for missing keys.
 */
export function t(key: TranslationKey, vars?: Record<string, string | number>): string {
  const raw = DICTS[activeLocale]?.[key] ?? en[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) =>
    name in vars ? String(vars[name]) : `{${name}}`
  );
}

/**
 * Translates a literal English phrase (used for the many small UI labels that do not need a key).
 * Missing phrases fall back to the English text. Supports {name} placeholders.
 */
export function L(phrase: string, vars?: Record<string, string | number>): string {
  const raw = (activeLocale !== 'en' ? PHRASES[activeLocale]?.[phrase] : undefined) ?? phrase;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => (name in vars ? String(vars[name]) : `{${name}}`));
}
