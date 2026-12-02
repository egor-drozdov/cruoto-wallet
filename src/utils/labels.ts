import { L } from '../i18n';
import type { ThemeMode } from '../types/wallet';

/** Localised theme name (evaluated at render time so it follows the language). */
export function themeLabel(id: ThemeMode): string {
  switch (id) {
    case 'light':
      return L('Light');
    case 'dark':
      return L('Dark');
    case 'auto':
      return L('Auto');
    case 'vip-gold':
      return L('VIP Gold');
    case 'vip-neon':
      return L('Cyber Neon');
    default:
      return id;
  }
}

/** Localised PIN / password strength label. */
export function strengthLabel(label: 'Weak' | 'Fair' | 'Strong' | 'Very strong'): string {
  switch (label) {
    case 'Weak':
      return L('Weak');
    case 'Fair':
      return L('Fair');
    case 'Strong':
      return L('Strong');
    default:
      return L('Very strong');
  }
}

/** Account names stored in English by default ("Main Account") follow the interface language. */
export function accountLabel(name: string): string {
  return name === 'Main Account' ? L('Main account') : name;
}
