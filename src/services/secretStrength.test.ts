import { describe, expect, it } from 'vitest';
import { evaluateSecretStrength } from './cryptoCore';

describe('evaluateSecretStrength', () => {
  it('rates PINs that attackers try first as Weak', () => {
    for (const pin of ['123456', '111111', '654321', '123123', '121212', '000000', '1234567890', '15031990', '150390', '19900315']) {
      expect(evaluateSecretStrength(pin, 'pin').score, pin).toBe(0);
    }
  });
  it('accepts random-looking PINs', () => {
    expect(evaluateSecretStrength('739152', 'pin').score).toBeGreaterThan(0);
    expect(evaluateSecretStrength('48613927', 'pin').score).toBeGreaterThanOrEqual(2);
  });
  it('rates common passwords as Weak', () => {
    for (const pw of ['password', 'Password1', 'qwertyuiop', 'abcdefgh', 'aaaaaaaa', '12345678', 'iloveyou2', 'P@ssw0rd']) {
      expect(evaluateSecretStrength(pw, 'password').score, pw).toBe(0);
    }
  });
  it('accepts long mixed passwords', () => {
    expect(evaluateSecretStrength('CruTest-Night#2026', 'password').score).toBe(3);
    expect(evaluateSecretStrength('orbit velvet lamp', 'password').score).toBeGreaterThan(0);
  });
});
