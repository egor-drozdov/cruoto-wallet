import { describe, expect, it } from 'vitest';
import * as svc from './service';
import { MemoryStore } from './store';

const salt = 'a-long-random-salt-value-1234567';
const NOW = Date.UTC(2026, 11, 2, 12) / 1000;
const joined = new Set<string>();
function mk(over: Partial<svc.Config> = {}, store = new MemoryStore(), nowSec = NOW) {
  const cfg: svc.Config = { channels: [], distributionStarted: false, phoneSalt: salt, blockedPhonePrefixes: [], points: svc.DEFAULT_POINTS, maxPendingPromos: 2, ...over };
  const members = { isMember: async (c: string, u: number) => joined.has(`${c}:${u}`) };
  return { store, ctx: { store, cfg, members, nowSec } as svc.Ctx };
}

describe('phone verification', () => {
  it('one phone = one account, points once', async () => {
    const { ctx, store } = mk();
    expect(await svc.verifyPhone(ctx, 1, '+79990000001')).toBe('ok');
    expect(await svc.verifyPhone(ctx, 1, '+79990000001')).toBe('already');
    expect(await svc.verifyPhone(ctx, 2, '7 999 000 0001')).toBe('phone_taken');
    expect(await store.balance(1)).toBe(100);
    expect(await store.balance(2)).toBe(0);
    expect((await store.getUser(2))!.verified).toBe(false);
  });
});

describe('referrals', () => {
  it('rewards inviter only after the invitee verifies, once, never self', async () => {
    const { ctx, store } = mk();
    await svc.verifyPhone(ctx, 1, '+79990000001');
    const code = (await store.getUser(1))!.refCode;
    await svc.ensureUser(ctx, 1, `ref_${code}`); // self referral ignored
    expect((await store.getUser(1))!.referredBy).toBeNull();
    await svc.ensureUser(ctx, 2, `ref_${code}`);
    expect(await store.balance(1)).toBe(100); // nothing yet
    await svc.verifyPhone(ctx, 2, '+79990000002');
    expect(await store.balance(1)).toBe(200);
    await svc.verifyPhone(ctx, 2, '+79990000002');
    expect(await store.balance(1)).toBe(200);
    expect(await store.referralCounts(1)).toEqual({ invited: 1, verified: 1 });
  });
  it('inviter who verifies later still gets the reward', async () => {
    const { ctx, store } = mk();
    await svc.ensureUser(ctx, 1);
    const code = (await store.getUser(1))!.refCode;
    await svc.ensureUser(ctx, 2, `ref_${code}`);
    await svc.verifyPhone(ctx, 2, '+79990000002');
    expect(await store.balance(1)).toBe(0);
    await svc.verifyPhone(ctx, 1, '+79990000001');
    expect(await store.balance(1)).toBe(200);
  });
  it('referral cannot be attached after verification', async () => {
    const { ctx, store } = mk();
    await svc.verifyPhone(ctx, 1, '+79990000001');
    await svc.verifyPhone(ctx, 2, '+79990000002');
    const code = (await store.getUser(1))!.refCode;
    await svc.ensureUser(ctx, 2, `ref_${code}`);
    expect((await store.getUser(2))!.referredBy).toBeNull();
  });
});

describe('quests', () => {
  it('daily is unique per UTC day', async () => {
    const { ctx, store } = mk();
    await svc.verifyPhone(ctx, 1, '+79990000001');
    const a = await svc.completeQuest(ctx, 1, 'daily');
    const b = await svc.completeQuest(ctx, 1, 'daily');
    expect([a.body.granted, b.body.granted]).toEqual([true, false]);
    const next = { ...ctx, nowSec: NOW + 86400 };
    expect((await svc.completeQuest(next, 1, 'daily')).body.granted).toBe(true);
    expect(await store.balance(1)).toBe(100 + 5 + 5);
  });
  it('requires verification', async () => {
    const { ctx } = mk();
    expect((await svc.completeQuest(ctx, 9, 'daily')).status).toBe(403);
  });
  it('channel quest checks membership; gate lists missing', async () => {
    const { ctx } = mk({ channels: ['@news'] });
    await svc.verifyPhone(ctx, 1, '+79990000001');
    expect((await svc.gate(ctx, 1)).body.missing).toEqual(['@news']);
    expect((await svc.completeQuest(ctx, 1, 'channel', '@news')).status).toBe(403);
    expect((await svc.completeQuest(ctx, 1, 'daily')).status).toBe(403); // gate blocks
    joined.add('@news:1');
    expect((await svc.completeQuest(ctx, 1, 'channel', '@news')).body.granted).toBe(true);
    expect((await svc.completeQuest(ctx, 1, 'channel', '@news')).body.granted).toBe(false);
    expect((await svc.completeQuest(ctx, 1, 'channel', '@other')).status).toBe(400);
    joined.clear();
  });
  it('gate is off by default', async () => {
    const { ctx } = mk();
    expect((await svc.gate(ctx, 1)).body).toEqual({ ok: true, enabled: false, missing: [], unknown: [] });
  });
});

describe('promo + leaderboard', () => {
  it('submit, duplicate, pending limit, approve once, reject', async () => {
    const { ctx, store } = mk();
    expect((await svc.promoSubmit(ctx, 1, 'https://tiktok.com/@a/video/1')).status).toBe(403);
    await svc.verifyPhone(ctx, 1, '+79990000001');
    const r = await svc.promoSubmit(ctx, 1, 'https://tiktok.com/@a/video/1?x=1');
    expect(r.body.status).toBe('pending');
    expect((await svc.promoSubmit(ctx, 1, 'https://tiktok.com/@a/video/1')).status).toBe(409);
    expect((await svc.promoSubmit(ctx, 1, 'https://evil.com/x/y')).status).toBe(400);
    await svc.promoSubmit(ctx, 1, 'https://instagram.com/reel/abc');
    expect((await svc.promoSubmit(ctx, 1, 'https://instagram.com/reel/def')).status).toBe(429);
    const id = r.body.id as number;
    expect(await svc.approvePromo(ctx, 99, id, 50)).toBe('ok');
    expect(await svc.approvePromo(ctx, 99, id, 50)).toBe('not_pending');
    expect(await svc.approvePromo(ctx, 99, 999, 50)).toBe('not_found');
    expect(await store.balance(1)).toBe(150);
    expect(await svc.rejectPromo(ctx, 99, id)).toBe('not_pending');
  });
  it('leaderboard hidden until distribution starts', async () => {
    const off = mk();
    expect((await svc.leaderboard(off.ctx, 1)).body).toEqual({ started: false });
    const on = mk({ distributionStarted: true });
    await svc.verifyPhone(on.ctx, 1, '+79990000001');
    await svc.verifyPhone(on.ctx, 2, '+79990000002');
    await svc.completeQuest(on.ctx, 2, 'daily');
    const b = (await svc.leaderboard(on.ctx, 1)).body as { entries: { rank: number; points: number; me: boolean }[]; me: { rank: number } };
    expect(b.entries.map((e) => e.points)).toEqual([105, 100]);
    expect(b.me.rank).toBe(2);
  });
});

describe('ledger uniqueness', () => {
  it('award is idempotent per quest id', async () => {
    const s = new MemoryStore();
    await s.createUser(1, 'abcdefgh', null, 0);
    expect(await s.award(1, 10, 'x', 'q', 0)).toBe(true);
    expect(await s.award(1, 10, 'x', 'q', 0)).toBe(false);
    await expect(s.award(1, 0, 'x', 'z', 0)).rejects.toThrow();
  });
});
