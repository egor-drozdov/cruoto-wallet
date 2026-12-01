/** Rewards business logic. Depends only on the Store and a membership checker, so it is unit-tested in memory. */
import { generateRefCode, hashPhone, isBlockedPhone, isTonAddress, normalizePromoUrl, parseRefPayload, utcDay } from './core';
import type { Store, User } from './store';

export interface Config {
  channels: string[];
  distributionStarted: boolean;
  botUsername?: string;
  phoneSalt: string;
  blockedPhonePrefixes: string[];
  points: { phone: number; channel: number; daily: number; referral: number };
  maxPendingPromos: number;
}

export const DEFAULT_POINTS = { phone: 100, channel: 50, daily: 5, referral: 100 };

export interface Membership { isMember(chat: string, userId: number): Promise<boolean | null> }

export interface Ctx { store: Store; cfg: Config; members: Membership; nowSec: number; cache?: Map<string, { v: boolean | null; exp: number }> }

export type Res = { status: number; body: Record<string, unknown> };
const ok = (body: Record<string, unknown> = {}): Res => ({ status: 200, body: { ok: true, ...body } });
const err = (status: number, error: string): Res => ({ status, body: { ok: false, error } });

/** Creates the account on first contact. `startParam` may carry ref_<code>. */
export async function ensureUser(ctx: Ctx, tgId: number, startParam?: string | null): Promise<{ user: User; created: boolean }> {
  const existing = await ctx.store.getUser(tgId);
  const refCode = parseRefPayload(startParam);
  if (existing) {
    if (refCode && !existing.referredBy && !existing.verified) {
      const inviter = await ctx.store.getUserByRef(refCode);
      if (inviter && inviter.tgId !== tgId && (await ctx.store.setReferredBy(tgId, inviter.tgId))) {
        return { user: (await ctx.store.getUser(tgId))!, created: false };
      }
    }
    return { user: existing, created: false };
  }
  const inviter = refCode ? await ctx.store.getUserByRef(refCode) : null;
  for (let i = 0; i < 5; i++) {
    try {
      return await ctx.store.createUser(tgId, generateRefCode(), inviter && inviter.tgId !== tgId ? inviter.tgId : null, ctx.nowSec);
    } catch (e) {
      if (i === 4) throw e; // ref_code collision: retry with a new code
    }
  }
  throw new Error('unreachable');
}

async function channelStatus(ctx: Ctx, chat: string, userId: number): Promise<boolean | null> {
  const key = `${chat}:${userId}`;
  const hit = ctx.cache?.get(key);
  if (hit && hit.exp > ctx.nowSec) return hit.v;
  const v = await ctx.members.isMember(chat, userId);
  // cache joined=true for a minute, failures and "not yet" for 15 s so users can join and retry quickly
  ctx.cache?.set(key, { v, exp: ctx.nowSec + (v ? 60 : 15) });
  return v;
}

export async function gate(ctx: Ctx, tgId: number): Promise<Res> {
  if (ctx.cfg.channels.length === 0) return ok({ enabled: false, missing: [], unknown: [] });
  const missing: string[] = [];
  const unknown: string[] = [];
  for (const ch of ctx.cfg.channels) {
    const m = await channelStatus(ctx, ch, tgId);
    if (m === false) missing.push(ch);
    else if (m === null) unknown.push(ch); // bot not admin or chat wrong: surfaced to the operator, not blocking
  }
  return ok({ enabled: true, missing, unknown });
}

export async function me(ctx: Ctx, tgId: number, startParam?: string | null): Promise<Res> {
  const { user } = await ensureUser(ctx, tgId, startParam);
  const [points, done] = await Promise.all([ctx.store.balance(tgId), ctx.store.completedQuests(tgId)]);
  return ok({
    verified: user.verified,
    points,
    walletTonAddress: user.walletTonAddress,
    refCode: user.refCode,
    refLink: ctx.cfg.botUsername ? `https://t.me/${ctx.cfg.botUsername}?start=ref_${user.refCode}` : null,
    completed: done,
    distributionStarted: ctx.cfg.distributionStarted,
  });
}

export async function setWallet(ctx: Ctx, tgId: number, address: unknown): Promise<Res> {
  if (typeof address !== 'string' || !isTonAddress(address)) return err(400, 'bad_address');
  await ensureUser(ctx, tgId);
  const r = await ctx.store.setWallet(tgId, address);
  return r === 'ok' ? ok() : err(409, 'wallet_taken');
}

/** Grants the invite reward to the inviter. Safe to call repeatedly: (inviter, ref:<invitee>) is unique. */
async function rewardInviter(ctx: Ctx, invitee: User): Promise<void> {
  if (!invitee.referredBy || !invitee.verified) return;
  const inviter = await ctx.store.getUser(invitee.referredBy);
  if (!inviter || !inviter.verified) return; // inviter must be a verified account too
  await ctx.store.award(inviter.tgId, ctx.cfg.points.referral, 'referral', `ref:${invitee.tgId}`, ctx.nowSec);
}

export type VerifyOutcome = 'ok' | 'already' | 'phone_taken' | 'blocked' | 'bad_phone';

/** Called by the bot when the user shares their own contact. The caller has already checked contact.user_id === from.id. */
export async function verifyPhone(ctx: Ctx, tgId: number, rawPhone: string): Promise<VerifyOutcome> {
  if (isBlockedPhone(rawPhone, ctx.cfg.blockedPhonePrefixes)) return 'blocked';
  let hash: string;
  try { hash = await hashPhone(rawPhone, ctx.cfg.phoneSalt); } catch { return 'bad_phone'; }
  await ensureUser(ctx, tgId);
  const r = await ctx.store.verifyUser(tgId, hash);
  if (r !== 'ok') return r;
  await ctx.store.award(tgId, ctx.cfg.points.phone, 'phone', 'phone', ctx.nowSec);
  const user = (await ctx.store.getUser(tgId))!;
  await rewardInviter(ctx, user);
  // invitees who verified before this user did: their invitation reward is granted now
  for (const inv of await ctx.store.verifiedInvitees(tgId)) {
    await ctx.store.award(tgId, ctx.cfg.points.referral, 'referral', `ref:${inv}`, ctx.nowSec);
  }
  return 'ok';
}

export async function completeQuest(ctx: Ctx, tgId: number, quest: unknown, channel?: unknown): Promise<Res> {
  const user = (await ensureUser(ctx, tgId)).user;
  if (quest === 'phone') {
    if (!user.verified) return err(403, 'not_verified');
    const fresh = await ctx.store.award(tgId, ctx.cfg.points.phone, 'phone', 'phone', ctx.nowSec);
    return ok({ granted: fresh, points: ctx.cfg.points.phone });
  }
  if (!user.verified) return err(403, 'not_verified');
  if (quest === 'daily') {
    const g = await gate(ctx, tgId);
    if ((g.body.missing as string[]).length > 0) return err(403, 'gate');
    const day = utcDay(ctx.nowSec * 1000);
    const fresh = await ctx.store.award(tgId, ctx.cfg.points.daily, 'daily', `daily:${day}`, ctx.nowSec);
    return ok({ granted: fresh, points: ctx.cfg.points.daily, day });
  }
  if (quest === 'channel') {
    if (typeof channel !== 'string' || !ctx.cfg.channels.includes(channel)) return err(400, 'unknown_channel');
    const m = await channelStatus(ctx, channel, tgId);
    if (m === null) return err(503, 'cannot_check');
    if (!m) return err(403, 'not_joined');
    const fresh = await ctx.store.award(tgId, ctx.cfg.points.channel, 'channel', `channel:${channel}`, ctx.nowSec);
    return ok({ granted: fresh, points: ctx.cfg.points.channel });
  }
  return err(400, 'unknown_quest');
}

export async function referrals(ctx: Ctx, tgId: number): Promise<Res> {
  const { user } = await ensureUser(ctx, tgId);
  const c = await ctx.store.referralCounts(tgId);
  return ok({ refCode: user.refCode, invited: c.invited, verified: c.verified, rewardPerVerified: ctx.cfg.points.referral });
}

export async function promoSubmit(ctx: Ctx, tgId: number, url: unknown): Promise<Res> {
  const user = (await ensureUser(ctx, tgId)).user;
  if (!user.verified) return err(403, 'not_verified');
  const clean = typeof url === 'string' ? normalizePromoUrl(url) : null;
  if (!clean) return err(400, 'bad_url');
  if ((await ctx.store.countPendingPromos(tgId)) >= ctx.cfg.maxPendingPromos) return err(429, 'too_many_pending');
  const r = await ctx.store.createPromo(tgId, clean, ctx.nowSec);
  if (r === 'duplicate') return err(409, 'duplicate');
  return ok({ id: r.id, status: 'pending' });
}

export async function leaderboard(ctx: Ctx, tgId: number): Promise<Res> {
  if (!ctx.cfg.distributionStarted) return { status: 200, body: { started: false } };
  const [top, mine, user] = await Promise.all([ctx.store.leaderboard(50), ctx.store.rankOf(tgId), ctx.store.getUser(tgId)]);
  return {
    status: 200,
    body: {
      started: true,
      entries: top.map((e, i) => ({ rank: i + 1, id: e.refCode, points: e.points, me: user?.refCode === e.refCode })),
      me: mine,
    },
  };
}

/* ---------------- admin (called from bot commands) ---------------- */

export async function approvePromo(ctx: Ctx, adminId: number, id: number, amount: number): Promise<'ok' | 'not_found' | 'not_pending' | 'bad_amount'> {
  if (!Number.isInteger(amount) || amount <= 0 || amount > 10000) return 'bad_amount';
  const p = await ctx.store.getPromo(id);
  if (!p) return 'not_found';
  if (!(await ctx.store.resolvePromo(id, 'approved', amount, adminId, ctx.nowSec))) return 'not_pending';
  await ctx.store.award(p.tgId, amount, 'promo', `promo:${id}`, ctx.nowSec);
  return 'ok';
}

export async function rejectPromo(ctx: Ctx, adminId: number, id: number): Promise<'ok' | 'not_found' | 'not_pending'> {
  const p = await ctx.store.getPromo(id);
  if (!p) return 'not_found';
  return (await ctx.store.resolvePromo(id, 'rejected', null, adminId, ctx.nowSec)) ? 'ok' : 'not_pending';
}
