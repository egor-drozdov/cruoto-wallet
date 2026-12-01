import { describe, it, expect } from 'vitest';
import { adjustEarmark, availableBalance, coveredAmount, daysLeft, goalProgress, overAllocation, sanitizeGoals, totalEarmarked, type Goal } from './goals';

const g = (o: Partial<Goal> = {}): Goal => ({
  id: 'a', name: 'Trip', emoji: '✈️', tokenId: 'ton', symbol: 'TON', targetKind: 'usd', target: 100, earmarked: 0, createdAt: 0, ...o,
});

describe('goal math', () => {
  it('sums earmarks per token and computes available', () => {
    const goals = [g({ earmarked: 3 }), g({ id: 'b', earmarked: 2 }), g({ id: 'c', tokenId: 'eth', earmarked: 9 })];
    expect(totalEarmarked(goals, 'ton')).toBe(5);
    expect(availableBalance(8, goals, 'ton')).toBe(3);
  });
  it('cannot earmark more than the balance', () => {
    const goals = [g({ earmarked: 3 })];
    expect(adjustEarmark(goals[0], 6, 8, goals).ok).toBe(false);
    const ok = adjustEarmark(goals[0], 5, 8, goals);
    expect(ok).toEqual({ ok: true, earmarked: 8 });
  });
  it('release is limited to the goal earmark', () => {
    const goals = [g({ earmarked: 3 })];
    expect(adjustEarmark(goals[0], -4, 10, goals)).toEqual({ ok: false, reason: 'too-much' });
    expect(adjustEarmark(goals[0], -3, 10, goals)).toEqual({ ok: true, earmarked: 0 });
    expect(adjustEarmark(goals[0], NaN, 10, goals).ok).toBe(false);
  });
  it('progress in USD and in token', () => {
    const usd = g({ earmarked: 2, target: 100 });
    expect(goalProgress(usd, 10, 25, [usd]).pct).toBe(50);
    const tok = g({ earmarked: 2, target: 4, targetKind: 'token' });
    expect(goalProgress(tok, 10, 25, [tok]).pct).toBe(50);
    const done = g({ earmarked: 5, target: 100 });
    const p = goalProgress(done, 10, 25, [done]);
    expect(p.pct).toBe(100);
    expect(p.reached).toBe(true);
  });
  it('balance drop: warns, never negative, progress uses covered share', () => {
    const goals = [g({ earmarked: 4 }), g({ id: 'b', earmarked: 4 })];
    expect(overAllocation(4, goals, 'ton')).toBe(4);
    expect(availableBalance(4, goals, 'ton')).toBe(0);
    expect(coveredAmount(goals[0], 4, goals)).toBe(2);
    expect(goalProgress(goals[0], 4, 10, goals).overAllocated).toBe(true);
    expect(overAllocation(0, goals, 'ton')).toBe(8);
    expect(goalProgress(goals[0], 0, 10, goals).pct).toBe(0);
    expect(availableBalance(-5, goals, 'ton')).toBe(0);
  });
  it('days left and sanitize', () => {
    const now = new Date('2026-12-02T10:00:00').getTime();
    expect(daysLeft('2026-12-05', now)).toBe(4);
    expect(daysLeft('2026-12-01', now)).toBeLessThan(0);
    expect(daysLeft(undefined, now)).toBeNull();
    expect(daysLeft('bad', now)).toBeNull();
    expect(sanitizeGoals([g(), { x: 1 }, null])).toHaveLength(1);
    expect(sanitizeGoals('x')).toEqual([]);
  });
});
