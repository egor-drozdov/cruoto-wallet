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

/** Placeholder text shown until the publisher fills in real details (see brand.ts LEGAL). */
const PLACEHOLDER: Record<string, string> = {
  publisher: '[PUBLISHER NAME: TO BE COMPLETED]',
  contact: '[CONTACT EMAIL: TO BE COMPLETED]',
  country: '[COUNTRY: TO BE COMPLETED]',
};

export function fillPlaceholders(text: string): string {
  return text.replace(/\{\{(publisher|contact|country)\}\}/g, (_, key: 'publisher' | 'contact' | 'country') => {
    return BRAND_CONFIG.LEGAL[key] ?? PLACEHOLDER[key];
  });
}

/** True while any placeholder is still unfilled. */
export function hasUnfilledPlaceholders(): boolean {
  const l = BRAND_CONFIG.LEGAL;
  return !l.publisher || !l.contact || !l.country;
}

/** Full documents exist in English and Russian; other languages get a translated summary. */
export function bundleFor(locale: LocaleCode): { bundle: LegalBundle; full: boolean } {
  if (locale === 'ru') return { bundle: ruJson as LegalBundle, full: true };
  return { bundle: enJson as LegalBundle, full: locale === 'en' };
}

export function summaryFor(locale: LocaleCode): LegalSummary | null {
  const s = (summaryJson as unknown as Record<string, LegalSummary>)[locale];
  return s ?? null;
}
