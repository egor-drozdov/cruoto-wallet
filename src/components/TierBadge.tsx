import React from 'react';
import { Sprout, Medal, Crown, Gem } from 'lucide-react';
import type { Tier } from '../services/tiers';

const STYLE: Record<Tier['id'], { bg: string; fg: string; Icon: React.FC<{ className?: string; style?: React.CSSProperties }> }> = {
  STARTER: { bg: 'linear-gradient(135deg, #d7f26a, #9bc92a)', fg: '#1d2a00', Icon: Sprout },
  SILVER: { bg: 'linear-gradient(135deg, #eef1f6, #a3adbd)', fg: '#2c3340', Icon: Medal },
  GOLD: { bg: 'linear-gradient(135deg, #ffe08a, #e0a21a)', fg: '#3a2800', Icon: Crown },
  PLATINUM: { bg: 'linear-gradient(135deg, #f4fbff, #8fd0ff 55%, #c7b3ff)', fg: '#1a2b44', Icon: Gem },
};

interface TierBadgeProps {
  tier: Tier;
  size?: number;
  dim?: boolean;
}

/** Round medal for a tier. Platinum has a slow light sweep. */
export const TierBadge: React.FC<TierBadgeProps> = ({ tier, size = 44, dim = false }) => {
  const { bg, fg, Icon } = STYLE[tier.id];
  return (
    <div
      className={`tier-badge ${tier.id === 'PLATINUM' ? 'platinum' : ''} shrink-0 rounded-full flex items-center justify-center`}
      style={{ width: size, height: size, background: bg, color: fg, opacity: dim ? 0.45 : 1 }}
      aria-hidden="true"
    >
      <Icon className="stroke-[2]" style={{ width: size * 0.5, height: size * 0.5 }} />
    </div>
  );
};
