import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchTelegramGifts, getMe } from './rewardsApi';

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe('rewardsApi', () => {
  it('is unavailable without VITE_REWARDS_API', async () => {
    vi.stubEnv('VITE_REWARDS_API', '');
    vi.stubGlobal('window', { Telegram: { WebApp: { initData: 'x=1' } } });
    expect(await getMe()).toEqual({ available: false });
    expect(await fetchTelegramGifts()).toEqual({ available: false });
  });
  it('is unavailable outside Telegram (no initData)', async () => {
    vi.stubEnv('VITE_REWARDS_API', 'https://api.example.com');
    vi.stubGlobal('window', {});
    expect(await getMe()).toEqual({ available: false });
  });
  it('sends the tma header and makes gift image urls absolute', async () => {
    vi.stubEnv('VITE_REWARDS_API', 'https://api.example.com/');
    vi.stubGlobal('window', { Telegram: { WebApp: { initData: 'a=1&hash=z' } } });
    const f = vi.fn(async () => new Response(JSON.stringify({ ok: true, gifts: [{ id: '1', type: 'regular', isUnique: false, title: 'Gift', imageUrl: '/api/gift-sticker/abc?s=1' }] })));
    vi.stubGlobal('fetch', f);
    const r = await fetchTelegramGifts();
    expect(f).toHaveBeenCalledWith('https://api.example.com/api/gifts', expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'tma a=1&hash=z' }) }));
    expect(r.available && r.ok && r.data.gifts[0].imageUrl).toBe('https://api.example.com/api/gift-sticker/abc?s=1');
  });
  it('maps server errors and network failure', async () => {
    vi.stubEnv('VITE_REWARDS_API', 'https://api.example.com');
    vi.stubGlobal('window', { Telegram: { WebApp: { initData: 'a=1' } } });
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: false, error: 'unauthorized' }), { status: 401 })));
    expect(await getMe()).toEqual({ available: true, ok: false, status: 401, error: 'unauthorized' });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('net'); }));
    expect(await getMe()).toEqual({ available: false });
  });
});
