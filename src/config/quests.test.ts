import { describe, expect, it } from 'vitest';
import { QUEST_CATALOG, PROMO_PLATFORMS } from './quests';
import { ECOSYSTEM, isHttpsUrl } from './ecosystem';

describe('quest catalogue', () => {
  it('has at least 30 unique quests across all categories', () => {
    expect(QUEST_CATALOG.length).toBeGreaterThanOrEqual(30);
    expect(new Set(QUEST_CATALOG.map((q) => q.id)).size).toBe(QUEST_CATALOG.length);
    for (const c of ['learn', 'security', 'wallet', 'social', 'promo']) {
      expect(QUEST_CATALOG.some((q) => q.category === c)).toBe(true);
    }
  });
  it('unlocks over time and rotates weekly sets', () => {
    expect(Math.max(...QUEST_CATALOG.map((q) => q.unlockDay ?? 0))).toBeGreaterThanOrEqual(20);
    const sets = new Set(QUEST_CATALOG.filter((q) => q.weeklySet !== undefined).map((q) => q.weeklySet));
    expect(sets.size).toBe(4);
  });
  it('promo quests are manual-review only (no automatic reward)', () => {
    for (const p of PROMO_PLATFORMS) {
      const q = QUEST_CATALOG.find((x) => x.id === p.id);
      expect(q?.kind).toBe('promo');
      expect(q?.rewardCru).toBe(0);
    }
  });
  it('ecosystem lists https TON projects only, without duplicates', () => {
    expect(new Set(ECOSYSTEM.map((e) => e.id)).size).toBe(ECOSYSTEM.length);
    for (const e of ECOSYSTEM) expect(isHttpsUrl(e.url)).toBe(true);
    expect(ECOSYSTEM.map((e) => e.url).join(' ')).not.toMatch(/uniswap|aave|lido|pancake/i);
  });
});
