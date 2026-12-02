import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { _resetRewardsState, getRewardsState, refreshRewards, syncWalletAddress } from './rewardsSync';

const store = new Map<string, string>();
beforeEach(() => {
  _resetRewardsState();
  store.clear();
  vi.stubEnv('VITE_REWARDS_API', 'https://api.example.com');
  vi.stubGlobal('window', { Telegram: { WebApp: { initData: 'a=1&hash=z' } } });
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const me = { ok: true, verified: false, points: 5, walletTonAddress: null, refCode: 'abcd2345', refLink: null, completed: [], distributionStarted: false };

function server() {
  const calls: { path: string; body?: unknown }[] = [];
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    const path = url.replace('https://api.example.com', '');
    calls.push({ path, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    if (path === '/api/me') return new Response(JSON.stringify(me));
    if (path === '/api/referrals') return new Response(JSON.stringify({ ok: true, refCode: 'abcd2345', invited: 2, verified: 1, rewardPerVerified: 100 }));
    if (path === '/api/wallet') return new Response(JSON.stringify({ ok: true }));
    return new Response(JSON.stringify({ ok: false, error: 'not_found' }), { status: 404 });
  });
  vi.stubGlobal('fetch', f);
  return calls;
}

describe('rewardsSync', () => {
  it('loads the server record and invite counts', async () => {
    server();
    await refreshRewards();
    const st = getRewardsState();
    expect(st.connected).toBe(true);
    expect(st.me?.refCode).toBe('abcd2345');
    expect(st.referrals?.invited).toBe(2);
  });

  it('sends the TON address once and never a decoy', async () => {
    const calls = server();
    await syncWalletAddress({ tonAddress: 'UQdecoy', isDecoy: true });
    expect(calls.some((c) => c.path === '/api/wallet')).toBe(false);
    await syncWalletAddress({ tonAddress: 'UQreal' });
    await syncWalletAddress({ tonAddress: 'UQreal' });
    expect(calls.filter((c) => c.path === '/api/wallet')).toEqual([{ path: '/api/wallet', body: { address: 'UQreal' } }]);
  });

  it('does nothing outside Telegram', async () => {
    const calls = server();
    vi.stubGlobal('window', {});
    await refreshRewards();
    await syncWalletAddress({ tonAddress: 'UQreal' });
    expect(calls).toEqual([]);
  });
});
