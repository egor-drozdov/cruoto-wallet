import React, { useState } from 'react';
import {
  Copy,
  CheckCircle2,
  Trophy,
  Compass,
  ExternalLink,
  Smartphone,
  Users,
  ArrowLeftRight,
  Calendar,
  PiggyBank,
  Gift,
  Download,
  ArrowUpRight,
  ChevronRight,
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { BRAND_CONFIG } from '../config/brand';
import { QUEST_CATALOG, type QuestDef } from '../config/quests';
import { VERIFIED_ECOSYSTEM_DAPPS, formatCurrency } from '../services/blockchainRpc';
import { TIER_LIST, annualFeeUsd, nextTier, progressToNext, tierFor } from '../services/tiers';
import { truncateMiddle } from '../utils/format';
import { TierBadge } from './TierBadge';
import { t as tr } from '../i18n';
import type { TranslationKey } from '../i18n/en';

const QUEST_ICONS: Record<QuestDef['icon'], React.FC<{ className?: string }>> = {
  invite: Users,
  home: Smartphone,
  daily: Calendar,
  swap: ArrowLeftRight,
  earn: PiggyBank,
  gift: Gift,
  backup: Download,
  send: ArrowUpRight,
};

export const BonusesTab: React.FC = () => {
  const {
    totalCruBalance,
    unlockedTransferableCru,
    effectiveCru,
    feeSavingsUsd,
    quests,
    claimQuest,
    activeAccount,
    showToast,
    setActiveTab,
    currency,
  } = useWallet();

  const [monthlyVolUsd, setMonthlyVolUsd] = useState(5000);

  const tier = tierFor(effectiveCru);
  const next = nextTier(tier);
  const pct = progressToNext(effectiveCru, tier);
  const starterFee = annualFeeUsd(monthlyVolUsd, BRAND_CONFIG.FEE_TIERS.STARTER);
  const unlockProgressPct =
    totalCruBalance > 0 ? Math.min(100, Math.max(0, (unlockedTransferableCru / totalCruBalance) * 100)) : null;

  const refLink = `https://t.me/${BRAND_CONFIG.TELEGRAM_BOT_USERNAME}/app?startapp=ref_${
    activeAccount?.tonAddress ?? 'CRUOTO'
  }`;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">{tr('bonuses.title')}</h1>
        <p className="text-[13px] mt-0.5" style={{ color: 'var(--tx2)' }}>{tr('bonuses.sub')}</p>
      </div>

      {/* Balance and tier: tap to see every tier */}
      <button
        onClick={() => setActiveTab('cru')}
        className={`tap cru-card p-5 space-y-4 w-full text-left ${
          tier.id === 'PLATINUM' ? 'platinum-border' : tier.vip ? 'vip-gold-border' : ''
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[13px] font-medium" style={{ color: 'var(--tx2)' }}>
              {tr('bonuses.balanceLabel')}
            </div>
            <div className="text-[34px] leading-[40px] font-bold tracking-[-0.02em] mt-0.5 tabular-nums">
              {totalCruBalance.toLocaleString('en-US')}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right">
              <div className="text-[15px] font-bold">{tier.label}</div>
              <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                {BRAND_CONFIG.IS_CRU_DEPLOYED ? tr('bonuses.liveToken') : tr('bonuses.preLaunch')}
              </div>
            </div>
            <TierBadge tier={tier} size={46} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold">{tr('bonuses.feeLine', { tier: tier.label, pct: tier.swapFeePct.toFixed(2) })}</span>
            <span style={{ color: 'var(--tx2)' }}>
              {next
                ? tr('cru.toNext', {
                    n: Math.max(0, Math.ceil(next.minCru - effectiveCru)).toLocaleString('en-US'),
                    tier: next.label,
                  })
                : tr('cru.maxTier')}
            </span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--elev)' }}>
            <div
              className="h-full rounded-full bar-grow"
              style={{ width: `${Math.max(3, pct)}%`, background: 'linear-gradient(90deg, var(--ac), var(--ac2))' }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 text-[12px]" style={{ color: 'var(--tx2)' }}>
          <span>
            {tr('bonuses.feesSaved')}{' '}
            <strong className="tabular-nums" style={{ color: 'var(--ok)' }}>${feeSavingsUsd.toFixed(2)}</strong>
          </span>
          <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--ac2)' }}>
            {tr('bonuses.viewTiers')} <ChevronRight className="w-3.5 h-3.5" />
          </span>
        </div>
        {unlockProgressPct !== null && (
          <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
            {tr('bonuses.unlocked', {
              a: unlockedTransferableCru.toLocaleString('en-US'),
              b: totalCruBalance.toLocaleString('en-US'),
              p: unlockProgressPct.toFixed(0),
            })}
          </div>
        )}
      </button>

      {/* Quests */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="text-[16px] font-bold">{tr('bonuses.questsTitle')}</div>
          <span className="text-[13px]" style={{ color: 'var(--tx2)' }}>
            {quests.filter((q) => q.completed && !q.repeatable24h).length}/{quests.length}
          </span>
        </div>
        {quests.map((q, i) => {
          const def = QUEST_CATALOG.find((d) => d.id === q.id);
          const Icon = def ? QUEST_ICONS[def.icon] : Gift;
          const onCooldown = Boolean(q.repeatable24h && q.lastClaimedAt && Date.now() - q.lastClaimedAt < 86_400_000);
          const isDone = (!q.repeatable24h && q.completed) || onCooldown;
          return (
            <div
              key={q.id}
              className="cru-card p-3.5 flex items-center gap-3 anim-pop"
              style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
            >
              <div
                className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isDone ? 'var(--elev)' : 'var(--t1)',
                  color: isDone ? 'var(--tx2)' : 'var(--ok)',
                }}
              >
                {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-semibold">{tr(`quest.${q.id}.t` as TranslationKey)}</div>
                <div className="text-[12px] leading-[16px] mt-0.5" style={{ color: 'var(--tx2)' }}>
                  {tr(`quest.${q.id}.d` as TranslationKey)}
                </div>
              </div>
              <button
                disabled={isDone}
                onClick={() => claimQuest(q.id)}
                className="tap px-3 h-9 rounded-[12px] text-[12px] font-bold shrink-0 disabled:opacity-60 tabular-nums"
                style={
                  isDone
                    ? { backgroundColor: 'var(--elev)', color: 'var(--tx2)' }
                    : { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                }
              >
                {onCooldown ? tr('quest.claimedToday') : isDone ? tr('quest.claimed') : `+${q.rewardCru.toLocaleString('en-US')}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Referral */}
      <div className="cru-card p-4 space-y-2.5">
        <div className="text-[14px] font-semibold">{tr('bonuses.referralTitle')}</div>
        <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>{tr('bonuses.referralBody')}</p>
        <div className="flex items-center gap-2">
          <div
            className="flex-1 px-3 py-2.5 rounded-[12px] text-[13px] font-medium tabular-nums break-all leading-snug"
            style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}
            title={refLink}
          >
            {truncateMiddle(refLink.replace('https://', ''), 24, 12)}
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(refLink);
              showToast(tr('bonuses.linkCopied'));
            }}
            aria-label={tr('recv.copy')}
            className="tap w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Fee calculator: every number comes from the tier table in brand.ts */}
      <div className="cru-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[15px] font-semibold">{tr('bonuses.calculatorTitle')}</div>
          <span className="text-[13px] font-bold tabular-nums" style={{ color: 'var(--ac2)' }}>
            {formatCurrency(monthlyVolUsd, currency)}
            {tr('bonuses.perMonth')}
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={100000}
          step={500}
          value={monthlyVolUsd}
          onChange={(e) => setMonthlyVolUsd(Number(e.target.value))}
          className="w-full cru-slider"
          aria-label={tr('bonuses.calc.monthly')}
        />
        <div className="space-y-1.5">
          {TIER_LIST.map((t) => {
            const fee = annualFeeUsd(monthlyVolUsd, t);
            const saved = starterFee - fee;
            const isYou = t.id === tier.id;
            return (
              <div
                key={t.id}
                className="flex items-center gap-3 px-3 py-2.5 rounded-[14px]"
                style={{ backgroundColor: isYou ? 'var(--t1)' : 'var(--elev)', outline: isYou ? '1.5px solid var(--ac)' : 'none' }}
              >
                <TierBadge tier={t} size={30} />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-semibold">
                    {t.label} · {t.swapFeePct.toFixed(2)}%
                    {isYou && (
                      <span className="ml-1.5 text-[10px] font-bold" style={{ color: 'var(--ok)' }}>
                        {tr('cru.youAreHere')}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                    {t.minCru === 0 ? tr('cru.fromStart') : tr('cru.unlocksAt', { n: t.minCru.toLocaleString('en-US') })}
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-[13px] font-bold">{formatCurrency(fee, currency)}</div>
                  <div className="text-[11px] font-semibold" style={{ color: saved > 0 ? 'var(--ok)' : 'var(--tx2)' }}>
                    {saved > 0 ? `−${formatCurrency(saved, currency)}` : tr('bonuses.calc.base')}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] leading-[16px]" style={{ color: 'var(--tx2)' }}>
          {tr('bonuses.calc.how')} {tr('bonuses.calculatorDisclaimer')}
        </p>
      </div>

      {/* Top holders: no fake data before the token exists */}
      <div className="cru-card p-4 space-y-2">
        <div className="flex items-center gap-2 text-[15px] font-semibold">
          <Trophy className="w-4 h-4" style={{ color: 'var(--warn)' }} />
          {tr('bonuses.topHolders')}
        </div>
        <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
          {BRAND_CONFIG.IS_CRU_DEPLOYED ? tr('bonuses.topHoldersLive') : tr('bonuses.topHoldersSoon')}
        </p>
      </div>

      {/* Verified ecosystem */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-[15px] font-semibold px-0.5">
          <Compass className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
          {tr('bonuses.verifiedEcosystem')}
        </div>
        <p className="text-[12px] leading-[17px] px-0.5" style={{ color: 'var(--tx2)' }}>{tr('bonuses.ecoBody')}</p>
        <div className="grid grid-cols-2 gap-2.5">
          {VERIFIED_ECOSYSTEM_DAPPS.map((d) => (
            <a
              key={d.name}
              href={d.url}
              target="_blank"
              rel="noreferrer"
              className="tap cru-card p-3.5 flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[14px]">{d.name}</span>
                <ExternalLink className="w-3.5 h-3.5" style={{ color: 'var(--tx2)' }} />
              </div>
              <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>{d.category}</div>
              <div className="text-[11px] font-semibold" style={{ color: 'var(--ok)' }}>
                {d.chain} · {d.badge}
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
