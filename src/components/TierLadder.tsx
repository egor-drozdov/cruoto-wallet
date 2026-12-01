import React, { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { TIER_LIST, type Tier } from '../services/tiers';
import { TierBadge } from './TierBadge';
import './bonuses/bonuses.css';
import { t as tr } from '../i18n';
import type { TranslationKey } from '../i18n/en';

function perksFor(tier: Tier): { key: TranslationKey; vars?: Record<string, string> }[] {
  const perks: { key: TranslationKey; vars?: Record<string, string> }[] = [
    { key: 'tier.p.swapFee', vars: { pct: tier.swapFeePct.toFixed(2) } },
    tier.multiSenderFeePct === 0
      ? { key: 'tier.p.multiFree' }
      : { key: 'tier.p.multiFee', vars: { pct: tier.multiSenderFeePct.toFixed(2) } },
  ];
  if (tier.id === 'STARTER') perks.push({ key: 'tier.p.themes' });
  if (tier.vip) {
    perks.push({ key: 'tier.p.vipThemes' });
    perks.push({ key: 'tier.p.border' });
  }
  if (tier.id === 'PLATINUM') perks.push({ key: 'tier.p.early' });
  if (tier.id !== 'STARTER') perks.push({ key: 'tier.p.badge', vars: { tier: tier.label } });
  return perks;
}

interface TierLadderProps {
  currentId: Tier['id'];
  effectiveCru: number;
}

/** All four tiers as expandable cards. Tapping a tier shows its fees and perks. */
export const TierLadder: React.FC<TierLadderProps> = ({ currentId, effectiveCru }) => {
  const [open, setOpen] = useState<Tier['id'] | null>(currentId);
  return (
    <div className="space-y-2.5">
      {TIER_LIST.map((tier, i) => {
        const reached = effectiveCru >= tier.minCru;
        const current = tier.id === currentId;
        const expanded = open === tier.id;
        return (
          <div
            key={tier.id}
            className={`cru-card overflow-hidden anim-pop ${tier.id === 'PLATINUM' ? 'bn-shine' : ''} ${current && tier.id === 'PLATINUM' ? 'platinum-border' : ''} ${
              current && tier.vip && tier.id !== 'PLATINUM' ? 'vip-gold-border' : ''
            }`}
            style={{ animationDelay: `${i * 70}ms`, outline: current ? '2px solid var(--ac)' : '2px solid transparent', transition: 'outline-color .3s' }}
          >
            <button
              onClick={() => setOpen(expanded ? null : tier.id)}
              className="tap w-full p-3.5 flex items-center gap-3 text-left"
              aria-expanded={expanded}
            >
              <TierBadge tier={tier} size={44} dim={!reached} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[16px] font-bold">{tier.label}</span>
                  {current && (
                    <span
                      className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                    >
                      {tr('cru.youAreHere')}
                    </span>
                  )}
                  {reached && !current && <Check className="w-4 h-4" style={{ color: 'var(--ok)' }} />}
                </div>
                <div className="text-[12px] mt-0.5 tabular-nums" style={{ color: 'var(--tx2)' }}>
                  {tier.minCru === 0
                    ? tr('cru.fromStart')
                    : tr('cru.unlocksAt', { n: tier.minCru.toLocaleString('en-US') })}{' '}
                  · {tier.swapFeePct.toFixed(2)}%
                </div>
              </div>
              <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} style={{ color: 'var(--tx2)' }} />
            </button>
            <div className={`bn-grid-open ${expanded ? 'open' : ''}`}>
              <div>
                <ul className="px-4 pb-4 space-y-1.5">
                  {perksFor(tier).map((p, pi) => (
                    <li
                      key={p.key + (p.vars?.pct ?? '')}
                      className="flex gap-2 text-[13px] leading-[18px]"
                      style={{
                        opacity: expanded ? 1 : 0,
                        transform: expanded ? 'none' : 'translateY(-4px)',
                        transition: `opacity .3s ${pi * 50}ms, transform .3s ${pi * 50}ms`,
                      }}
                    >
                      <Check className="w-4 h-4 shrink-0 mt-px" style={{ color: 'var(--ok)' }} />
                      <span>{tr(p.key, p.vars)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
