import { describe, expect, it } from 'vitest';
import { Address } from '@ton/core';
import { auraParams, normalizeAddress } from './aura';

const TON = 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N';

describe('address aura', () => {
  it('is the same for every spelling of one TON address', () => {
    const a = Address.parse(TON);
    const forms = [TON, a.toString({ bounceable: true }), a.toString({ bounceable: false }), a.toRawString()];
    const codes = new Set(forms.map((f) => auraParams(f).code));
    expect(codes.size).toBe(1);
  });

  it('ignores letter case of EVM addresses', () => {
    const lower = '0xd8da6bf26964af9d7eed9e03e53415d37aa96045';
    expect(auraParams(lower)).toEqual(auraParams('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045'));
  });

  it('gives a look-alike address (same start and end) a different aura', () => {
    const real = '0xd8da6bf26964af9d7eed9e03e53415d37aa96045';
    const fake = '0xd8da6bf26964af9d7eed9e03e53415d37aa96045'.replace('9d7eed', '1a2b3c');
    expect(fake.slice(0, 6)).toBe(real.slice(0, 6));
    expect(fake.slice(-6)).toBe(real.slice(-6));
    expect(auraParams(fake).code).not.toBe(auraParams(real).code);
  });

  it('keeps the colours apart and the pattern valid', () => {
    for (let i = 0; i < 50; i++) {
      const p = auraParams(`0x${i.toString(16).padStart(40, '0')}`);
      expect(p.hues.every((h) => h >= 0 && h < 360)).toBe(true);
      expect(['rings', 'petals', 'waves', 'orbits']).toContain(p.pattern);
      expect(p.count).toBeGreaterThanOrEqual(5);
    }
  });

  it('leaves TRON addresses as typed', () => {
    expect(normalizeAddress(' TLa2f6VPqDgRE67v1736s7bJ8Ray5wYjU7 ')).toBe('TLa2f6VPqDgRE67v1736s7bJ8Ray5wYjU7');
  });
});
