import { describe, expect, it } from 'vitest';
import { hashPhone, isBlockedPhone, isTonAddress, normalizePromoUrl, parseRefPayload, RateLimiter, signInitData, verifyInitData } from './core';

const TOKEN = '123456:TEST_TOKEN';
const NOW = 1_800_000_000;
const user = JSON.stringify({ id: 4242, first_name: 'Ann', language_code: 'ru' });

describe('initData', () => {
  it('accepts a correctly signed payload', async () => {
    const s = await signInitData({ auth_date: String(NOW - 10), query_id: 'AAH', user, start_param: 'ref_abcdefgh' }, TOKEN);
    const r = await verifyInitData(s, TOKEN, NOW);
    expect(r.ok && r.data.user.id).toBe(4242);
    expect(r.ok && r.data.startParam).toBe('ref_abcdefgh');
  });
  it('rejects a wrong token, tampering, old and future auth_date', async () => {
    const s = await signInitData({ auth_date: String(NOW - 10), user }, TOKEN);
    expect((await verifyInitData(s, '999:OTHER', NOW)).ok).toBe(false);
    expect((await verifyInitData(s.replace('4242', '4243'), TOKEN, NOW)).ok).toBe(false);
    const old = await signInitData({ auth_date: String(NOW - 90000), user }, TOKEN);
    expect(await verifyInitData(old, TOKEN, NOW)).toEqual({ ok: false, reason: 'expired' });
    const fut = await signInitData({ auth_date: String(NOW + 4000), user }, TOKEN);
    expect(await verifyInitData(fut, TOKEN, NOW)).toEqual({ ok: false, reason: 'expired' });
  });
  it('rejects missing hash and garbage', async () => {
    expect((await verifyInitData('auth_date=1&user=%7B%7D', TOKEN, NOW)).ok).toBe(false);
    expect((await verifyInitData('', TOKEN, NOW)).ok).toBe(false);
  });
  it('matches a hand-computed Telegram vector (key "WebAppData")', async () => {
    // independent computation with node:crypto
    const { createHmac } = await import('node:crypto');
    const fields = { auth_date: String(NOW), user, chat_type: 'sender' };
    const dcs = Object.entries(fields).map(([k, v]) => `${k}=${v}`).sort().join('\n');
    const secret = createHmac('sha256', 'WebAppData').update(TOKEN).digest();
    const hash = createHmac('sha256', secret).update(dcs).digest('hex');
    const p = new URLSearchParams(fields); p.set('hash', hash);
    expect((await verifyInitData(p.toString(), TOKEN, NOW)).ok).toBe(true);
  });
});

describe('phone hash', () => {
  const salt = 'a-long-random-salt-value-1234567';
  it('is stable across formatting and differs by salt/number', async () => {
    const a = await hashPhone('+7 (999) 123-45-67', salt);
    expect(a).toBe(await hashPhone('79991234567', salt));
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toBe(await hashPhone('79991234568', salt));
    expect(a).not.toBe(await hashPhone('79991234567', salt + 'x'));
    expect(a).not.toContain('7999123');
  });
  it('rejects bad numbers and weak salt; prefix block works', async () => {
    await expect(hashPhone('123', salt)).rejects.toThrow();
    await expect(hashPhone('79991234567', 'short')).rejects.toThrow();
    expect(isBlockedPhone('+1 555 000 1111', ['1'])).toBe(true);
    expect(isBlockedPhone('+7 999 000 1111', ['1'])).toBe(false);
    expect(isBlockedPhone('+1 555', [])).toBe(false);
  });
});

describe('misc', () => {
  it('ref payload, ton address, promo url', () => {
    expect(parseRefPayload('ref_abcdefgh')).toBe('abcdefgh');
    expect(parseRefPayload('ref_ABC')).toBeNull();
    expect(isTonAddress('UQ' + 'a'.repeat(46))).toBe(true);
    expect(isTonAddress('0:' + 'a'.repeat(64))).toBe(true);
    expect(isTonAddress('hello')).toBe(false);
    expect(normalizePromoUrl('https://www.tiktok.com/@u/video/123?utm=1#x')).toBe('https://www.tiktok.com/@u/video/123');
    expect(normalizePromoUrl('http://tiktok.com/@u/video/1')).toBeNull();
    expect(normalizePromoUrl('https://evil.com/tiktok.com/x')).toBeNull();
    expect(normalizePromoUrl('https://nottiktok.com/@u/video/1')).toBeNull();
  });
  it('rate limiter windows', () => {
    const r = new RateLimiter(2, 1000);
    expect([r.allow('k', 0), r.allow('k', 1), r.allow('k', 2)]).toEqual([true, true, false]);
    expect(r.allow('k', 1001)).toBe(true);
  });
});
