/** Storage interface for the rewards logic, with a D1 implementation and an in-memory one (tests). */

export interface User {
  tgId: number;
  walletTonAddress: string | null;
  refCode: string;
  referredBy: number | null;
  verified: boolean;
  createdAt: number;
}

export interface Promo {
  id: number;
  tgId: number;
  url: string;
  status: 'pending' | 'approved' | 'rejected';
  amount: number | null;
  createdAt: number;
}

export interface Store {
  getUser(tgId: number): Promise<User | null>;
  getUserByRef(code: string): Promise<User | null>;
  /** Creates the user or returns the existing one. */
  createUser(tgId: number, refCode: string, referredBy: number | null, nowSec: number): Promise<{ user: User; created: boolean }>;
  /** Sets the inviter only if none is set yet and the user is not verified. */
  setReferredBy(tgId: number, inviter: number): Promise<boolean>;
  setWallet(tgId: number, address: string): Promise<'ok' | 'taken'>;
  /** Marks verified and stores the phone hash atomically. 'phone_taken' if another account has this hash. */
  verifyUser(tgId: number, phoneHash: string): Promise<'ok' | 'phone_taken' | 'already'>;
  /** Adds points once per (tgId, questId). Returns false when it was already granted. */
  award(tgId: number, amount: number, reason: string, questId: string, nowSec: number): Promise<boolean>;
  balance(tgId: number): Promise<number>;
  completedQuests(tgId: number): Promise<string[]>;
  referralCounts(tgId: number): Promise<{ invited: number; verified: number }>;
  /** Telegram IDs of verified invitees (internal use only, never returned by the API). */
  verifiedInvitees(tgId: number): Promise<number[]>;
  createPromo(tgId: number, url: string, nowSec: number): Promise<{ id: number } | 'duplicate'>;
  countPendingPromos(tgId: number): Promise<number>;
  listPendingPromos(limit: number): Promise<Promo[]>;
  getPromo(id: number): Promise<Promo | null>;
  /** Only works while the submission is pending. */
  resolvePromo(id: number, status: 'approved' | 'rejected', amount: number | null, reviewer: number, nowSec: number): Promise<boolean>;
  leaderboard(limit: number): Promise<{ refCode: string; points: number }[]>;
  rankOf(tgId: number): Promise<{ rank: number; points: number } | null>;
}

/* ------------------------------------------------------------------ in-memory */

export class MemoryStore implements Store {
  users = new Map<number, User & { phoneHash?: string }>();
  ledger: { tgId: number; amount: number; reason: string; questId: string; at: number }[] = [];
  promos: (Promo & { reviewedBy?: number })[] = [];

  async getUser(id: number) { const u = this.users.get(id); return u ? this.pub(u) : null; }
  private pub(u: User & { phoneHash?: string }): User {
    const { phoneHash: _p, ...rest } = u;
    return { ...rest };
  }
  async getUserByRef(code: string) {
    for (const u of this.users.values()) if (u.refCode === code) return this.pub(u);
    return null;
  }
  async createUser(tgId: number, refCode: string, referredBy: number | null, now: number) {
    const ex = this.users.get(tgId);
    if (ex) return { user: this.pub(ex), created: false };
    const u = { tgId, walletTonAddress: null, refCode, referredBy, verified: false, createdAt: now };
    this.users.set(tgId, u);
    return { user: this.pub(u), created: true };
  }
  async setReferredBy(tgId: number, inviter: number) {
    const u = this.users.get(tgId);
    if (!u || u.referredBy !== null || u.verified || inviter === tgId || !this.users.has(inviter)) return false;
    u.referredBy = inviter;
    return true;
  }
  async setWallet(tgId: number, address: string) {
    for (const u of this.users.values()) if (u.tgId !== tgId && u.walletTonAddress === address) return 'taken' as const;
    const u = this.users.get(tgId);
    if (u) u.walletTonAddress = address;
    return 'ok' as const;
  }
  async verifyUser(tgId: number, phoneHash: string) {
    const u = this.users.get(tgId);
    if (!u) throw new Error('no_user');
    if (u.verified) return 'already' as const;
    for (const o of this.users.values()) if (o.phoneHash === phoneHash) return 'phone_taken' as const;
    u.verified = true;
    u.phoneHash = phoneHash;
    return 'ok' as const;
  }
  async award(tgId: number, amount: number, reason: string, questId: string, at: number) {
    if (!(amount > 0)) throw new Error('bad_amount');
    if (this.ledger.some((l) => l.tgId === tgId && l.questId === questId)) return false;
    this.ledger.push({ tgId, amount, reason, questId, at });
    return true;
  }
  async balance(tgId: number) { return this.ledger.filter((l) => l.tgId === tgId).reduce((s, l) => s + l.amount, 0); }
  async completedQuests(tgId: number) { return this.ledger.filter((l) => l.tgId === tgId).map((l) => l.questId); }
  async referralCounts(tgId: number) {
    const inv = [...this.users.values()].filter((u) => u.referredBy === tgId);
    return { invited: inv.length, verified: inv.filter((u) => u.verified).length };
  }
  async verifiedInvitees(tgId: number) {
    return [...this.users.values()].filter((u) => u.referredBy === tgId && u.verified).map((u) => u.tgId);
  }
  async createPromo(tgId: number, url: string, at: number) {
    if (this.promos.some((p) => p.url === url)) return 'duplicate' as const;
    const id = this.promos.length + 1;
    this.promos.push({ id, tgId, url, status: 'pending', amount: null, createdAt: at });
    return { id };
  }
  async countPendingPromos(tgId: number) { return this.promos.filter((p) => p.tgId === tgId && p.status === 'pending').length; }
  async listPendingPromos(limit: number) { return this.promos.filter((p) => p.status === 'pending').slice(0, limit).map((p) => ({ ...p })); }
  async getPromo(id: number) { const p = this.promos.find((x) => x.id === id); return p ? { ...p } : null; }
  async resolvePromo(id: number, status: 'approved' | 'rejected', amount: number | null, reviewer: number) {
    const p = this.promos.find((x) => x.id === id);
    if (!p || p.status !== 'pending') return false;
    p.status = status; p.amount = amount; p.reviewedBy = reviewer;
    return true;
  }
  private totals() {
    const m = new Map<number, number>();
    for (const l of this.ledger) if (this.users.get(l.tgId)?.verified) m.set(l.tgId, (m.get(l.tgId) ?? 0) + l.amount);
    return m;
  }
  async leaderboard(limit: number) {
    return [...this.totals()].sort((a, b) => b[1] - a[1]).slice(0, limit)
      .map(([id, points]) => ({ refCode: this.users.get(id)!.refCode, points }));
  }
  async rankOf(tgId: number) {
    const t = this.totals();
    const mine = t.get(tgId);
    if (mine === undefined) return null;
    return { rank: 1 + [...t.values()].filter((v) => v > mine).length, points: mine };
  }
}

/* ------------------------------------------------------------------ D1 */

export interface D1Result<T> { results: T[]; meta?: { changes?: number; last_row_id?: number } }
export interface D1Stmt {
  bind(...values: unknown[]): D1Stmt;
  run(): Promise<{ meta?: { changes?: number; last_row_id?: number } }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}
export interface D1Like { prepare(sql: string): D1Stmt }

type UserRow = { tg_id: number; wallet_ton_address: string | null; ref_code: string; referred_by: number | null; verified: number; created_at: number };
const toUser = (r: UserRow): User => ({
  tgId: r.tg_id, walletTonAddress: r.wallet_ton_address, refCode: r.ref_code,
  referredBy: r.referred_by, verified: !!r.verified, createdAt: r.created_at,
});
type PromoRow = { id: number; tg_id: number; url: string; status: Promo['status']; amount: number | null; created_at: number };
const toPromo = (r: PromoRow): Promo => ({ id: r.id, tgId: r.tg_id, url: r.url, status: r.status, amount: r.amount, createdAt: r.created_at });
const isUnique = (e: unknown) => /UNIQUE|constraint/i.test(String((e as Error)?.message ?? e));
const USER_COLS = 'tg_id, wallet_ton_address, ref_code, referred_by, verified, created_at';

export class D1Store implements Store {
  constructor(private db: D1Like) {}

  async getUser(id: number) {
    const r = await this.db.prepare(`SELECT ${USER_COLS} FROM users WHERE tg_id = ?`).bind(id).first<UserRow>();
    return r ? toUser(r) : null;
  }
  async getUserByRef(code: string) {
    const r = await this.db.prepare(`SELECT ${USER_COLS} FROM users WHERE ref_code = ?`).bind(code).first<UserRow>();
    return r ? toUser(r) : null;
  }
  async createUser(tgId: number, refCode: string, referredBy: number | null, now: number) {
    const res = await this.db.prepare('INSERT OR IGNORE INTO users (tg_id, ref_code, referred_by, verified, created_at) VALUES (?, ?, ?, 0, ?)')
      .bind(tgId, refCode, referredBy, now).run();
    const user = (await this.getUser(tgId))!;
    return { user, created: (res.meta?.changes ?? 0) > 0 };
  }
  async setReferredBy(tgId: number, inviter: number) {
    if (inviter === tgId) return false;
    const res = await this.db.prepare(
      'UPDATE users SET referred_by = ? WHERE tg_id = ? AND referred_by IS NULL AND verified = 0 AND EXISTS (SELECT 1 FROM users WHERE tg_id = ?)'
    ).bind(inviter, tgId, inviter).run();
    return (res.meta?.changes ?? 0) > 0;
  }
  async setWallet(tgId: number, address: string) {
    try {
      await this.db.prepare('UPDATE users SET wallet_ton_address = ? WHERE tg_id = ?').bind(address, tgId).run();
      return 'ok' as const;
    } catch (e) {
      if (isUnique(e)) return 'taken' as const;
      throw e;
    }
  }
  async verifyUser(tgId: number, phoneHash: string) {
    try {
      const res = await this.db.prepare('UPDATE users SET verified = 1, phone_hash = ? WHERE tg_id = ? AND verified = 0').bind(phoneHash, tgId).run();
      return (res.meta?.changes ?? 0) > 0 ? ('ok' as const) : ('already' as const);
    } catch (e) {
      if (isUnique(e)) return 'phone_taken' as const;
      throw e;
    }
  }
  async award(tgId: number, amount: number, reason: string, questId: string, now: number) {
    if (!(amount > 0)) throw new Error('bad_amount');
    const res = await this.db.prepare('INSERT OR IGNORE INTO points_ledger (tg_id, amount, reason, quest_id, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(tgId, amount, reason, questId, now).run();
    if ((res.meta?.changes ?? 0) === 0) return false;
    await this.db.prepare('INSERT OR IGNORE INTO quests_completed (tg_id, quest_id, completed_at) VALUES (?, ?, ?)').bind(tgId, questId, now).run();
    return true;
  }
  async balance(tgId: number) {
    const r = await this.db.prepare('SELECT COALESCE(SUM(amount), 0) AS s FROM points_ledger WHERE tg_id = ?').bind(tgId).first<{ s: number }>();
    return r?.s ?? 0;
  }
  async completedQuests(tgId: number) {
    const r = await this.db.prepare('SELECT quest_id FROM quests_completed WHERE tg_id = ?').bind(tgId).all<{ quest_id: string }>();
    return r.results.map((x) => x.quest_id);
  }
  async referralCounts(tgId: number) {
    const r = await this.db.prepare('SELECT COUNT(*) AS invited, COALESCE(SUM(verified), 0) AS verified FROM users WHERE referred_by = ?')
      .bind(tgId).first<{ invited: number; verified: number }>();
    return { invited: r?.invited ?? 0, verified: r?.verified ?? 0 };
  }
  async verifiedInvitees(tgId: number) {
    const r = await this.db.prepare('SELECT tg_id FROM users WHERE referred_by = ? AND verified = 1').bind(tgId).all<{ tg_id: number }>();
    return r.results.map((x) => x.tg_id);
  }
  async createPromo(tgId: number, url: string, now: number) {
    const res = await this.db.prepare('INSERT OR IGNORE INTO promo_submissions (tg_id, url, status, created_at) VALUES (?, ?, \'pending\', ?)').bind(tgId, url, now).run();
    if ((res.meta?.changes ?? 0) === 0) return 'duplicate' as const;
    return { id: res.meta!.last_row_id as number };
  }
  async countPendingPromos(tgId: number) {
    const r = await this.db.prepare('SELECT COUNT(*) AS n FROM promo_submissions WHERE tg_id = ? AND status = \'pending\'').bind(tgId).first<{ n: number }>();
    return r?.n ?? 0;
  }
  async listPendingPromos(limit: number) {
    const r = await this.db.prepare('SELECT id, tg_id, url, status, amount, created_at FROM promo_submissions WHERE status = \'pending\' ORDER BY id LIMIT ?').bind(limit).all<PromoRow>();
    return r.results.map(toPromo);
  }
  async getPromo(id: number) {
    const r = await this.db.prepare('SELECT id, tg_id, url, status, amount, created_at FROM promo_submissions WHERE id = ?').bind(id).first<PromoRow>();
    return r ? toPromo(r) : null;
  }
  async resolvePromo(id: number, status: 'approved' | 'rejected', amount: number | null, reviewer: number, now: number) {
    const res = await this.db.prepare('UPDATE promo_submissions SET status = ?, amount = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ? AND status = \'pending\'')
      .bind(status, amount, reviewer, now, id).run();
    return (res.meta?.changes ?? 0) > 0;
  }
  async leaderboard(limit: number) {
    const r = await this.db.prepare(
      'SELECT u.ref_code AS ref_code, SUM(l.amount) AS points FROM points_ledger l JOIN users u ON u.tg_id = l.tg_id WHERE u.verified = 1 GROUP BY l.tg_id ORDER BY points DESC, l.tg_id LIMIT ?'
    ).bind(limit).all<{ ref_code: string; points: number }>();
    return r.results.map((x) => ({ refCode: x.ref_code, points: x.points }));
  }
  async rankOf(tgId: number) {
    const mine = await this.db.prepare('SELECT SUM(l.amount) AS p FROM points_ledger l JOIN users u ON u.tg_id = l.tg_id WHERE l.tg_id = ? AND u.verified = 1').bind(tgId).first<{ p: number | null }>();
    if (!mine || mine.p == null) return null;
    const higher = await this.db.prepare(
      'SELECT COUNT(*) AS n FROM (SELECT l.tg_id FROM points_ledger l JOIN users u ON u.tg_id = l.tg_id WHERE u.verified = 1 GROUP BY l.tg_id HAVING SUM(l.amount) > ?)'
    ).bind(mine.p).first<{ n: number }>();
    return { rank: (higher?.n ?? 0) + 1, points: mine.p };
  }
}
