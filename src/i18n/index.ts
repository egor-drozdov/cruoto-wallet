import { en, type PartialDict, type TranslationKey } from './en';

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

// English is built in. Other languages are separate files loaded on demand (loadLocale), so the
// first screen does not download all seven languages.
const DICTS: Partial<Record<LocaleCode, PartialDict>> = { en };
const PHRASES: Partial<Record<LocaleCode, Record<string, string>>> = {};

const LOADERS: Record<Exclude<LocaleCode, 'en'>, () => Promise<[PartialDict, Record<string, string>]>> = {
  ru: () => Promise.all([import('./ru').then((m) => m.ru as PartialDict), import('./phrases.ru').then((m) => m.ruPhrases)]),
  uk: () => Promise.all([import('./uk').then((m) => m.uk as PartialDict), import('./phrases.uk').then((m) => m.ukPhrases)]),
  es: () => Promise.all([import('./es').then((m) => m.es as PartialDict), import('./phrases.es').then((m) => m.esPhrases)]),
  de: () => Promise.all([import('./de').then((m) => m.de as PartialDict), import('./phrases.de').then((m) => m.dePhrases)]),
  fr: () => Promise.all([import('./fr').then((m) => m.fr as PartialDict), import('./phrases.fr').then((m) => m.frPhrases)]),
  th: () => Promise.all([import('./th').then((m) => m.th as PartialDict), import('./phrases.th').then((m) => m.thPhrases)]),
};

const pending: Partial<Record<LocaleCode, Promise<void>>> = {};

export const isLocaleLoaded = (locale: LocaleCode): boolean => Boolean(DICTS[locale]);

/** Downloads a language once. Resolves at once for English or a language already loaded. */
export function loadLocale(locale: LocaleCode): Promise<void> {
  if (locale === 'en' || DICTS[locale]) return Promise.resolve();
  pending[locale] ??= LOADERS[locale]().then(
    ([dict, phrases]) => {
      DICTS[locale] = dict;
      PHRASES[locale] = phrases;
    },
    (e) => {
      delete pending[locale]; // offline: try again next time; English is shown meanwhile
      throw e;
    },
  );
  return pending[locale]!;
}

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
