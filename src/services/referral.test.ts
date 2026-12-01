import { describe, expect, it } from 'vitest';
import { buildShareUrl, buildStartParam, parseStartParam } from './referral';

describe('referral links', () => {
  it('round-trips code and unicode name', () => {
    const p = buildStartParam('abc12345', 'Егор 🚀');
    expect(p).toMatch(/^ref_abc12345_[A-Za-z0-9_-]+$/);
    expect(parseStartParam(p)).toEqual({ code: 'abc12345', name: 'Егор 🚀' });
  });
  it('works without a name and rejects junk', () => {
    expect(parseStartParam(buildStartParam('abc12345', '  '))).toEqual({ code: 'abc12345', name: '' });
    expect(parseStartParam('hello')).toBeNull();
    expect(parseStartParam(null)).toBeNull();
  });
  it('builds a telegram share url', () => {
    const u = buildShareUrl('https://t.me/x?startapp=ref_a', 'hi there');
    expect(u.startsWith('https://t.me/share/url?url=')).toBe(true);
    expect(u).toContain('&text=hi%20there');
  });
});
