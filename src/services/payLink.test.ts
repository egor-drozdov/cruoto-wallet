import { describe, expect, it } from 'vitest';
import { Address } from '@ton/core';
import { buildPayLink, buildPayParam, normalizeAmount, parsePayParam } from './payLink';

const ADDR = 'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N';

describe('"Pay me" links', () => {
  it('round-trips address, amount and a Cyrillic comment within Telegram limits', () => {
    const param = buildPayParam({ address: ADDR, amount: '1,5', comment: 'За пиццу 🍕' });
    expect(param).toMatch(/^pay_[A-Za-z0-9_-]+$/);
    expect(param.length).toBeLessThanOrEqual(512);
    const r = parsePayParam(param)!;
    expect(r.amount).toBe('1.5');
    expect(r.comment).toBe('За пиццу 🍕');
    expect(Address.parse(r.address).equals(Address.parse(ADDR))).toBe(true);
    expect(buildPayLink({ address: ADDR, amount: '2', comment: '' })).toContain('?startapp=pay_');
  });

  it('accepts only sensible amounts', () => {
    expect(normalizeAmount('0')).toBeNull();
    expect(normalizeAmount('-1')).toBeNull();
    expect(normalizeAmount('1e5')).toBeNull();
    expect(normalizeAmount('abc')).toBeNull();
    expect(normalizeAmount('2000000')).toBeNull();
    expect(normalizeAmount('0.000000001')).toBe('0.000000001');
    expect(normalizeAmount('10')).toBe('10');
    expect(normalizeAmount('12.5')).toBe('12.5');
  });

  it('rejects tampered or malformed links', () => {
    const b64 = (o: unknown) => 'pay_' + btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(parsePayParam(null)).toBeNull();
    expect(parsePayParam('ref_abc')).toBeNull();
    expect(parsePayParam('pay_!!!')).toBeNull();
    expect(parsePayParam(b64({ a: 'not-an-address', m: '1' }))).toBeNull();
    expect(parsePayParam(b64({ a: ADDR, m: '-5' }))).toBeNull();
    expect(parsePayParam(b64({ a: ADDR }))).toBeNull();
    expect(parsePayParam('pay_' + 'A'.repeat(600))).toBeNull();
  });

  it('strips control characters and caps the comment', () => {
    const r = parsePayParam(buildPayParam({ address: ADDR, amount: '1', comment: 'a\u0000b\nc' + 'x'.repeat(100) }))!;
    // eslint-disable-next-line no-control-regex
    expect(r.comment).not.toMatch(/[\u0000-\u001f]/);
    expect(r.comment.length).toBeLessThanOrEqual(64);
  });
});
