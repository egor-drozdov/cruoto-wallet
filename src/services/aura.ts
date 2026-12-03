/**
 * Address aura: a picture drawn from the whole address, so a look-alike address (same first and last
 * characters, the usual "address poisoning" trick) gets a completely different picture.
 * Everything is computed on the device from the address alone.
 */
import { sha256 } from '@noble/hashes/sha2.js';
import { Address } from '@ton/core';

/** One spelling per address: TON friendly/raw forms and EVM letter case all map to the same aura. */
export function normalizeAddress(input: string): string {
  const a = input.trim();
  if (/^0x[0-9a-fA-F]{40}$/.test(a)) return a.toLowerCase();
  if (/^(bc1|tb1)[0-9a-zA-Z]+$/i.test(a)) return a.toLowerCase();
  if (/^(-1|0):[0-9a-fA-F]{64}$/.test(a) || /^[A-Za-z0-9_+/-]{48}$/.test(a)) {
    try {
      return Address.parse(a).toRawString().toLowerCase();
    } catch {
      /* not a TON address */
    }
  }
  return a; // TRON (base58, case-sensitive) and anything else: as typed
}

export type AuraPattern = 'rings' | 'petals' | 'waves' | 'orbits';

export interface AuraParams {
  hues: [number, number, number];
  pattern: AuraPattern;
  rotation: number;
  count: number;
  /** a few hex characters of the fingerprint, handy for tests and accessibility labels */
  code: string;
}

const PATTERNS: AuraPattern[] = ['rings', 'petals', 'waves', 'orbits'];

export function auraParams(address: string): AuraParams {
  const h = sha256(new TextEncoder().encode(normalizeAddress(address)));
  const hue0 = ((h[0] << 8) | h[1]) % 360;
  // Second and third colours sit well apart on the colour wheel so every aura has contrast.
  const hue1 = (hue0 + 90 + (h[2] % 120)) % 360;
  const hue2 = (hue0 + 200 + (h[3] % 100)) % 360;
  return {
    hues: [hue0, hue1, hue2],
    pattern: PATTERNS[h[4] % PATTERNS.length],
    rotation: ((h[5] << 8) | h[6]) % 360,
    count: 5 + (h[7] % 5),
    code: Array.from(h.slice(0, 3), (b) => b.toString(16).padStart(2, '0')).join(''),
  };
}
