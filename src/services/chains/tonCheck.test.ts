import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildCheckLink, buildCheckParam, checkSeedFromMnemonic, checkWallet, parseCheckParam } from './tonCheck';
import { openedWithCheck } from '../checkParam';
import { getMe } from '../rewardsApi';
import { tonKeys } from './tonKeys';

const PHRASE = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('TON crypto checks', () => {
  it('derives the same check from the same phrase and number, and a different one otherwise', () => {
    const a = checkSeedFromMnemonic(PHRASE, 0);
    expect(a).toHaveLength(32);
    expect(checkSeedFromMnemonic(`  ${PHRASE.toUpperCase()} `, 0)).toEqual(a);
    expect(checkSeedFromMnemonic(PHRASE, 1)).not.toEqual(a);
  });

  it('never reuses the account key or address', async () => {
    const { wallet } = await tonKeys(PHRASE, 0, 'standard');
    const check = checkWallet(checkSeedFromMnemonic(PHRASE, 0));
    expect(check.wallet.address.equals(wallet.address)).toBe(false);
  });

  it('puts the key into a Telegram start parameter and reads it back', () => {
    const seed = checkSeedFromMnemonic(PHRASE, 3);
    const param = buildCheckParam(seed);
    expect(param).toMatch(/^chk_[A-Za-z0-9_-]{43}$/);
    expect(param.length).toBeLessThanOrEqual(64);
    expect(parseCheckParam(param)).toEqual(seed);
    expect(buildCheckLink(seed)).toContain(`?startapp=${param}`);
    expect(checkWallet(parseCheckParam(param)!).address).toBe(checkWallet(seed).address);
  });

  it('rejects malformed parameters', () => {
    expect(parseCheckParam(null)).toBeNull();
    expect(parseCheckParam('ref_abcd2345')).toBeNull();
    expect(parseCheckParam('chk_short')).toBeNull();
    expect(parseCheckParam('chk_' + 'a'.repeat(44))).toBeNull();
    expect(parseCheckParam('chk_' + '!'.repeat(43))).toBeNull();
  });

  it('sends nothing to the rewards server when the app was opened with a check', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    vi.stubEnv('VITE_REWARDS_API', 'https://api.example.com');
    vi.stubGlobal('window', {
      Telegram: { WebApp: { initData: 'a=1&hash=z', initDataUnsafe: { start_param: buildCheckParam(new Uint8Array(32)) } } },
      location: { search: '' },
    });
    expect(openedWithCheck()).toBe(true);
    expect(await getMe()).toEqual({ available: false });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
