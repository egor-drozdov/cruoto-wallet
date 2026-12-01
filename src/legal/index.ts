import { BRAND_CONFIG } from '../config/brand';
import enJson from './en.json';
import ruJson from './ru.json';
import summaryJson from './summary.json';
import type { LocaleCode } from '../i18n';

export interface LegalSection {
  h: string;
  p: string[];
  list?: string[];
}
export interface LegalDoc {
  id: string;
  title: string;
  intro: string;
  sections: LegalSection[];
}
export interface LegalBundle {
  lang: string;
  version: string;
  docs: LegalDoc[];
}
export interface LegalSummary {
  title: string;
  note: string;
  items: [string, string][];
}

export const LEGAL_VERSION: string = enJson.version;
export const LEGAL_DOC_IDS = enJson.docs.map((d) => d.id);

type DocLang = 'en' | 'ru';

/**
 * Publisher details. If they are not configured (see brand.ts LEGAL) the documents use plain wording
 * that points to the public project page instead of a named company, so nothing is invented.
 */
const DEFAULTS: Record<DocLang, { publisher: string; country: string }> = {
  en: {
    publisher: 'the Cruoto Wallet project maintainers',
    country: 'the country where the publisher resides',
  },
  ru: {
    publisher: 'разработчики проекта Cruoto Wallet',
    country: 'страны проживания издателя',
  },
};

export function fillPlaceholders(text: string, lang: DocLang = 'en'): string {
  const l = BRAND_CONFIG.LEGAL;
  const issues = `${BRAND_CONFIG.GITHUB_REPO_URL}/issues`;
  return text
    .replace(/\{\{publisher\}\}/g, l.publisher ?? DEFAULTS[lang].publisher)
    .replace(/\{\{contact\}\}/g, l.contact ?? issues)
    .replace(/\{\{country\}\}/g, l.country ?? DEFAULTS[lang].country);
}

/** Full documents exist in English and Russian; other languages get a translated summary. */
export function bundleFor(locale: LocaleCode): { bundle: LegalBundle; full: boolean; docLang: DocLang } {
  if (locale === 'ru') return { bundle: ruJson as LegalBundle, full: true, docLang: 'ru' };
  return { bundle: enJson as LegalBundle, full: locale === 'en', docLang: 'en' };
}

export function summaryFor(locale: LocaleCode): LegalSummary | null {
  const s = (summaryJson as unknown as Record<string, LegalSummary>)[locale];
  return s ?? null;
}
