import { describe, it, expect } from 'vitest';
import { pickStartParam, cleanName } from './inviteParam';

describe('invite welcome helpers', () => {
  it('prefers Telegram param, falls back to query', () => {
    expect(pickStartParam('ref_abc', '?startapp=ref_zzz')).toBe('ref_abc');
    expect(pickStartParam(undefined, '?startapp=ref_zzz')).toBe('ref_zzz');
    expect(pickStartParam('', '?tgWebAppStartParam=ref_q')).toBe('ref_q');
    expect(pickStartParam(undefined, '')).toBeNull();
  });
  it('cleans and truncates the name', () => {
    expect(cleanName('  Ann\u0000\n ')).toBe('Ann');
    expect(cleanName('x'.repeat(50))).toHaveLength(32);
  });
});
