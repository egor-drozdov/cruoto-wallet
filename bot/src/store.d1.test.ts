import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { D1Store, type D1Like, type D1Stmt } from './store';
import * as svc from './service';

// Runs the real SQL of D1Store against node's built-in SQLite through a D1-shaped adapter.
async function open(): Promise<D1Like | null> {
  let DatabaseSync: any;
  try { ({ DatabaseSync } = await import('node:sqlite' as string)); } catch { return null; }
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql: string, params: unknown[] = []): D1Stmt => ({
    bind: (...v) => stmt(sql, v),
    run: async () => { const r = db.prepare(sql).run(...params); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    first: async <T>() => (db.prepare(sql).get(...params) as T) ?? null,
    all: async <T>() => ({ results: db.prepare(sql).all(...params) as T[] }),
  });
  return { prepare: (sql: string) => stmt(sql) };
}

describe('D1Store (sqlite)', () => {
  it('enforces phone / ledger uniqueness and computes ranks', async () => {
    const d1 = await open();
    if (!d1) return;
    const store = new D1Store(d1);
    const ctx: svc.Ctx = { store, nowSec: 1_800_000_000, members: { isMember: async () => true }, cfg: { channels: [], distributionStarted: true, phoneSalt: 'a-long-random-salt-value-1234567', blockedPhonePrefixes: [], points: svc.DEFAULT_POINTS, maxPendingPromos: 3 } };
    expect(await svc.verifyPhone(ctx, 1, '+79990000001')).toBe('ok');
    const code = (await store.getUser(1))!.refCode;
    await svc.ensureUser(ctx, 2, `ref_${code}`);
    expect(await svc.verifyPhone(ctx, 2, '+79990000001')).toBe('phone_taken');
    expect(await svc.verifyPhone(ctx, 2, '+79990000002')).toBe('ok');
    expect(await store.balance(1)).toBe(200);
    expect(await store.award(1, 5, 'daily', 'daily:2026-12-02', 1)).toBe(true);
    expect(await store.award(1, 5, 'daily', 'daily:2026-12-02', 1)).toBe(false);
    expect(await store.setWallet(1, 'UQ' + 'a'.repeat(46))).toBe('ok');
    expect(await store.setWallet(2, 'UQ' + 'a'.repeat(46))).toBe('taken');
    expect(await store.referralCounts(1)).toEqual({ invited: 1, verified: 1 });
    expect((await store.rankOf(2))!.rank).toBe(2);
    expect((await store.leaderboard(10))[0].points).toBe(205);
    const p = await store.createPromo(1, 'https://tiktok.com/@a/video/1', 1);
    expect(await store.createPromo(2, 'https://tiktok.com/@a/video/1', 1)).toBe('duplicate');
    expect(typeof p).toBe('object');
    expect(await svc.approvePromo(ctx, 9, (p as { id: number }).id, 20)).toBe('ok');
    expect(await store.balance(1)).toBe(225);
  });
});
