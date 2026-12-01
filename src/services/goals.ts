/**
 * Savings goals = earmarks. Nothing moves on-chain: the crypto stays in the user's wallet and a goal
 * only marks part of a token balance as "set aside". All maths here is pure and unit-tested.
 */

export interface Goal {
  id: string;
  name: string;
  emoji: string;
  /** Wallet token id (TokenAsset.id) the goal is funded with. */
  tokenId: string;
  symbol: string;
  /** Target is expressed in USD or in the token itself. */
  targetKind: 'usd' | 'token';
  target: number;
  /** Optional deadline, YYYY-MM-DD. */
  deadline?: string;
  /** Amount of the token that is set aside (nominal, token units). */
  earmarked: number;
  createdAt: number;
  /** True once the celebration for reaching the goal was shown. */
  celebrated?: boolean;
}

export const GOALS_KEY = 'cruoto_goals_v2';

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

export function totalEarmarked(goals: Goal[], tokenId: string): number {
  return goals.reduce((s, g) => (g.tokenId === tokenId ? s + num(g.earmarked) : s), 0);
}

/** Part of the balance that is not set aside (never negative). */
export function availableBalance(balance: number, goals: Goal[], tokenId: string): number {
  return Math.max(0, num(balance) - totalEarmarked(goals, tokenId));
}

/** How much the balance is short of the set-aside total (0 when everything is covered). */
export function overAllocation(balance: number, goals: Goal[], tokenId: string): number {
  return Math.max(0, totalEarmarked(goals, tokenId) - num(balance));
}

/** Share of a goal's earmark that the real balance still covers (0..1). */
export function coverage(balance: number, goals: Goal[], tokenId: string): number {
  const total = totalEarmarked(goals, tokenId);
  if (total <= 0) return 1;
  return Math.min(1, num(balance) / total);
}

/** Amount of this goal actually backed by the balance. */
export function coveredAmount(goal: Goal, balance: number, goals: Goal[]): number {
  return num(goal.earmarked) * coverage(balance, goals, goal.tokenId);
}

export interface GoalProgress {
  covered: number;
  valueUsd: number;
  /** 0..100 */
  pct: number;
  reached: boolean;
  overAllocated: boolean;
}

export function goalProgress(goal: Goal, balance: number, priceUsd: number, goals: Goal[]): GoalProgress {
  const covered = coveredAmount(goal, balance, goals);
  const valueUsd = covered * num(priceUsd);
  const current = goal.targetKind === 'usd' ? valueUsd : covered;
  const pct = goal.target > 0 ? Math.min(100, Math.max(0, (current / goal.target) * 100)) : 0;
  return {
    covered,
    valueUsd,
    pct,
    reached: goal.target > 0 && current >= goal.target - 1e-12,
    overAllocated: coverage(balance, goals, goal.tokenId) < 1,
  };
}

export type AdjustResult = { ok: true; earmarked: number } | { ok: false; reason: 'invalid' | 'insufficient' | 'too-much' };

/** Set aside more (amount > 0) or release (amount < 0). Cannot earmark more than the available balance. */
export function adjustEarmark(goal: Goal, delta: number, balance: number, goals: Goal[]): AdjustResult {
  if (!Number.isFinite(delta) || delta === 0) return { ok: false, reason: 'invalid' };
  if (delta > 0) {
    const room = availableBalance(balance, goals, goal.tokenId);
    if (delta > room + 1e-12) return { ok: false, reason: 'insufficient' };
    return { ok: true, earmarked: num(goal.earmarked) + delta };
  }
  const take = -delta;
  if (take > num(goal.earmarked) + 1e-12) return { ok: false, reason: 'too-much' };
  return { ok: true, earmarked: Math.max(0, num(goal.earmarked) - take) };
}

/** Whole days until the deadline (negative when past), or null without a valid deadline. */
export function daysLeft(deadline: string | undefined, now: number = Date.now()): number | null {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return null;
  const end = new Date(`${deadline}T23:59:59`).getTime();
  if (!Number.isFinite(end)) return null;
  const d = (end - now) / 86_400_000;
  return d < 0 ? Math.floor(d) : Math.ceil(d);
}

/** Keeps only well-formed goals from stored JSON. */
export function sanitizeGoals(raw: unknown): Goal[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (g): g is Goal =>
      !!g && typeof g.id === 'string' && typeof g.name === 'string' && typeof g.tokenId === 'string' &&
      (g.targetKind === 'usd' || g.targetKind === 'token') && typeof g.target === 'number' && typeof g.earmarked === 'number'
  );
}
