import { describe, expect, it } from 'vitest';
import { DAY_MS, countdownParts, isoWeekNumber, nextStreak, questStateAt, type ScheduleDef } from './questSchedule';

const T0 = Date.UTC(2026, 11, 2, 12); // Wed 2 Dec 2026, ISO week 49
const base: ScheduleDef = { id: 'x', period: 'once', kind: 'claim' };

describe('questSchedule', () => {
  it('computes ISO week numbers', () => {
    expect(isoWeekNumber(T0)).toBe(49);
    expect(isoWeekNumber(Date.UTC(2027, 0, 1))).toBe(53); // Fri 1 Jan 2027 belongs to 2026-W53
    expect(isoWeekNumber(Date.UTC(2027, 0, 4))).toBe(1);
  });
  it('unlocks N days after first launch', () => {
    const def = { ...base, unlockDay: 3 };
    const s = questStateAt(def, undefined, { now: T0 + DAY_MS, firstLaunch: T0 });
    expect(s.status).toBe('locked');
    expect(s.at).toBe(T0 + 3 * DAY_MS);
    expect(questStateAt(def, undefined, { now: T0 + 3 * DAY_MS, firstLaunch: T0 }).status).toBe('open');
  });
  it('daily cooldown and weekly window', () => {
    const daily = { ...base, period: 'daily' as const };
    expect(questStateAt(daily, { lastClaimedAt: T0 - 1000 }, { now: T0, firstLaunch: 0 }).status).toBe('cooldown');
    expect(questStateAt(daily, { lastClaimedAt: T0 - DAY_MS - 1 }, { now: T0, firstLaunch: 0 }).status).toBe('open');
    const weekly = { ...base, period: 'weekly' as const };
    expect(questStateAt(weekly, { lastClaimedAt: T0 - 2 * DAY_MS }, { now: T0, firstLaunch: 0 }).status).toBe('cooldown');
    expect(questStateAt(weekly, { lastClaimedAt: T0 - 8 * DAY_MS }, { now: T0, firstLaunch: 0 }).status).toBe('open');
  });
  it('rotates weekly sets (49 % 4 = 1)', () => {
    const inSet = { ...base, period: 'weekly' as const, weeklySet: 1 };
    const outSet = { ...base, period: 'weekly' as const, weeklySet: 2 };
    expect(questStateAt(inSet, undefined, { now: T0, firstLaunch: 0 }).status).toBe('open');
    const s = questStateAt(outSet, undefined, { now: T0, firstLaunch: 0 });
    expect(s.status).toBe('locked');
    expect(isoWeekNumber((s.at ?? 0) + DAY_MS) % 4).toBe(2);
  });
  it('handles done, streak gate and season end', () => {
    expect(questStateAt(base, { completed: true }, { now: T0, firstLaunch: 0 }).status).toBe('done');
    const st = { ...base, needsStreak: 7 };
    expect(questStateAt(st, undefined, { now: T0, firstLaunch: 0, streak: 3 }).status).toBe('needsStreak');
    expect(questStateAt(st, undefined, { now: T0, firstLaunch: 0, streak: 7 }).status).toBe('open');
    const season = { ...base, period: 'season' as const, seasonEnd: '2026-12-01' };
    expect(questStateAt(season, undefined, { now: T0, firstLaunch: 0 }).status).toBe('ended');
  });
  it('streak steps', () => {
    const a = nextStreak({ lastDay: '', count: 0 }, T0);
    expect(a.count).toBe(1);
    expect(nextStreak(a, T0 + 3600_000).count).toBe(1);
    expect(nextStreak(a, T0 + DAY_MS).count).toBe(2);
    expect(nextStreak(a, T0 + 3 * DAY_MS).count).toBe(1);
  });
  it('formats countdowns', () => {
    expect(countdownParts(3 * DAY_MS - 5)).toEqual({ n: 3, unit: 'd' });
    expect(countdownParts(5 * 3_600_000)).toEqual({ n: 5, unit: 'h' });
    expect(countdownParts(1000)).toEqual({ n: 1, unit: 'm' });
  });
});
