import { BRAND_CONFIG } from '../config/brand';

export type Tier = (typeof BRAND_CONFIG.FEE_TIERS)[keyof typeof BRAND_CONFIG.FEE_TIERS];

/** Tiers from lowest to highest threshold. */
export const TIER_LIST: Tier[] = [
  BRAND_CONFIG.FEE_TIERS.STARTER,
  BRAND_CONFIG.FEE_TIERS.SILVER,
  BRAND_CONFIG.FEE_TIERS.GOLD,
  BRAND_CONFIG.FEE_TIERS.PLATINUM,
];

export function tierFor(effectiveCru: number): Tier {
  let current = TIER_LIST[0];
  for (const t of TIER_LIST) if (effectiveCru >= t.minCru) current = t;
  return current;
}

export function nextTier(tier: Tier): Tier | null {
  const i = TIER_LIST.findIndex((t) => t.id === tier.id);
  return i >= 0 && i < TIER_LIST.length - 1 ? TIER_LIST[i + 1] : null;
}

/** Share (0..100) of the way from the current tier threshold to the next one. */
export function progressToNext(effectiveCru: number, tier: Tier): number {
  const next = nextTier(tier);
  if (!next) return 100;
  const span = next.minCru - tier.minCru;
  return Math.min(100, Math.max(0, ((effectiveCru - tier.minCru) / span) * 100));
}

export interface Stake {
  id: string;
  amount: number;
  lockDays: number;
  multiplier: number;
  startedAt: number;
  endsAt: number;
}

/** Weight of a stake in the tier calculation: the extra weight comes from the lock multiplier. */
export function effectiveCruFor(totalCru: number, stakes: Stake[]): number {
  const bonus = stakes.reduce((sum, s) => sum + s.amount * (s.multiplier - 1), 0);
  return totalCru + bonus;
}

/** Annual interface fee in USD for a monthly swap volume at a tier. */
export function annualFeeUsd(monthlyVolumeUsd: number, tier: Tier): number {
  return monthlyVolumeUsd * 12 * (tier.swapFeePct / 100);
}
