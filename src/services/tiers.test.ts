import { describe, expect, it } from 'vitest';
import { BRAND_CONFIG } from '../config/brand';
import { annualFeeUsd, effectiveCruFor, nextTier, progressToNext, tierFor, TIER_LIST } from './tiers';

describe('tier ladder', () => {
  it('has strictly increasing thresholds and strictly decreasing fees', () => {
    for (let i = 1; i < TIER_LIST.length; i++) {
      expect(TIER_LIST[i].minCru).toBeGreaterThan(TIER_LIST[i - 1].minCru);
      expect(TIER_LIST[i].swapFeePct).toBeLessThan(TIER_LIST[i - 1].swapFeePct);
    }
  });

  it('keeps bps and pct in sync', () => {
    for (const t of TIER_LIST) {
      expect(t.swapFeePct).toBeCloseTo(t.swapFeeBps / 100, 5);
      expect(t.multiSenderFeePct).toBeCloseTo(t.multiSenderFeeBps / 100, 5);
    }
  });

  it('picks the tier at and around each threshold', () => {
    expect(tierFor(0).id).toBe('STARTER');
    expect(tierFor(9_999).id).toBe('STARTER');
    expect(tierFor(10_000).id).toBe('SILVER');
    expect(tierFor(99_999).id).toBe('SILVER');
    expect(tierFor(100_000).id).toBe('GOLD');
    expect(tierFor(1_000_000).id).toBe('PLATINUM');
    expect(tierFor(5_000_000).id).toBe('PLATINUM');
  });

  it('reports progress to the next tier and 100 at the top', () => {
    expect(progressToNext(5_000, BRAND_CONFIG.FEE_TIERS.STARTER)).toBeCloseTo(50, 5);
    expect(nextTier(BRAND_CONFIG.FEE_TIERS.PLATINUM)).toBeNull();
    expect(progressToNext(9_999_999, BRAND_CONFIG.FEE_TIERS.PLATINUM)).toBe(100);
  });

  it('adds only the multiplier bonus of staked amounts', () => {
    const stake = { id: 's', amount: 10_000, lockDays: 90, multiplier: 1.25, startedAt: 0, endsAt: 1 };
    expect(effectiveCruFor(20_000, [stake])).toBeCloseTo(22_500, 5);
    expect(effectiveCruFor(20_000, [])).toBe(20_000);
  });

  it('computes annual fees from the tier percentage', () => {
    expect(annualFeeUsd(5_000, BRAND_CONFIG.FEE_TIERS.STARTER)).toBeCloseTo(300, 5);
    expect(annualFeeUsd(5_000, BRAND_CONFIG.FEE_TIERS.PLATINUM)).toBeCloseTo(60, 5);
  });
});
