import { describe, expect, it } from 'vitest';
import { Address } from '@ton/core';
import { findLookalike, sameAccount } from './addressPoisoning';

const VITALIK = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
const FAKE_EVM = '0xd8dA00000000000000000000000000000AA96045';

describe('address poisoning guard', () => {
  it('flags an EVM address that copies the start and end of a known one', () => {
    expect(findLookalike(FAKE_EVM, [VITALIK])).toBe(VITALIK);
  });
  it('does not flag the same address in another letter case', () => {
    expect(findLookalike(VITALIK.toLowerCase(), [VITALIK])).toBeNull();
    expect(sameAccount(VITALIK.toLowerCase(), VITALIK)).toBe(true);
  });
  it('does not flag unrelated addresses', () => {
    expect(findLookalike('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266', [VITALIK])).toBeNull();
  });
  it('treats TON bounceable and non-bounceable forms as one account', () => {
    const eq = 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N';
    const uq = Address.parse(eq).toString({ bounceable: false });
    expect(uq.startsWith('UQ')).toBe(true);
    expect(sameAccount(eq, uq)).toBe(true);
  });
  it('flags a TRON lookalike', () => {
    const real = 'TWd4WrZ9wn84f5x1hZhL4DHvk738ns5jwb';
    const fake = real.slice(0, 4) + 'A'.repeat(real.length - 9) + real.slice(-5);
    expect(fake).toHaveLength(34);
    expect(findLookalike(fake, [real])).toBe(real);
  });
});
