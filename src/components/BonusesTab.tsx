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
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { BRAND_CONFIG } from '../config/brand';
import { VERIFIED_ECOSYSTEM_DAPPS } from '../services/blockchainRpc';
import { truncateMiddle } from '../utils/format';
import { t as tr } from '../i18n';

const ANONYMOUS_LEADERBOARD = [
  { rank: 1, addr: 'UQAbc1...9xYz', cru: 48200 },
  { rank: 2, addr: 'UQK9mP...4rTq', cru: 31950 },
  { rank: 3, addr: 'UQZ4xL...7nWp', cru: 22400 },
  { rank: 4, addr: 'UQW2vB...1kLm', cru: 14800 },
  { rank: 5, addr: 'UQR7cN...8sDf', cru: 9250 },
];

const QUEST_ICONS: Record<string, React.FC<{ className?: string }>> = {
  'invite-friend': Users,
  'home-screen': Smartphone,
  'daily-checkin': Calendar,
  'first-swap': ArrowLeftRight,
  'first-earn': PiggyBank,
  'gift-split': Gift,
};

export const BonusesTab: React.FC = () => {
  const {
    totalCruBalance,
    unlockedTransferableCru,
    feeTier,
    feeSavingsUsd,
    quests,
    claimQuest,
    activeAccount,
    showToast,
  } = useWallet();

  const [monthlyVolUsd, setMonthlyVolUsd] = useState(5000);

  const starterAnnualFee = monthlyVolUsd * 12 * 0.005;
  const silverAnnualSave = starterAnnualFee * 0.5;
  const vipGoldAnnualSave = starterAnnualFee;

  const nextTierTarget =
    feeTier.id === 'STARTER' ? 500 : feeTier.id === 'SILVER' ? 2000 : 2000;
  const toNextTier = Math.max(0, nextTierTarget - totalCruBalance);
  const tierProgressPct =
    nextTierTarget > 0 ? Math.min(100, Math.max(0, (totalCruBalance / nextTierTarget) * 100)) : 0;
  // B9: Guard against 0/0 showing 100%
  const unlockProgressPct =
    totalCruBalance > 0
      ? Math.min(100, Math.max(0, (unlockedTransferableCru / totalCruBalance) * 100))
      : null;

  const refLink = `https://t.me/${BRAND_CONFIG.TELEGRAM_BOT_USERNAME}/app?startapp=ref_${
    activeAccount?.tonAddress ?? 'CRUOTO'
  }`;

  return (
    <div className="space-y-4">
      <h1 className="text-[28px] font-bold tracking-[-0.02em]">{tr('bonuses.title')}</h1>

      {/* $CRU Balance & Tier Hero Card (matches s-Bonuses) */}
      <div
        className={`cru-card p-5 space-y-4 ${
          feeTier.id === 'VIP_GOLD' ? 'vip-gold-border' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[13px] font-medium" style={{ color: 'var(--tx2)' }}>
              {tr('bonuses.balanceLabel')}
            </div>
            <div className="text-[36px] leading-[42px] font-bold tracking-[-0.02em] mt-0.5 tabular-nums">
              {totalCruBalance.toLocaleString()}
            </div>
          </div>
          <span
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0"
            style={{
              backgroundColor: BRAND_CONFIG.IS_CRU_DEPLOYED ? 'var(--t1)' : 'var(--elev)',
              color: BRAND_CONFIG.IS_CRU_DEPLOYED ? 'var(--ok)' : 'var(--tx2)',
            }}
          >
            {BRAND_CONFIG.IS_CRU_DEPLOYED ? tr('bonuses.liveToken') : tr('bonuses.preLaunch')}
          </span>
        </div>

        {/* Tier Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold">
              {feeTier.label} · {feeTier.swapFeePct.toFixed(2)}% fee
            </span>
            <span style={{ color: 'var(--tx2)' }}>
              {feeTier.id === 'VIP_GOLD'
                ? 'Max tier reached'
                : `${toNextTier.toLocaleString()} CRU to ${feeTier.id === 'STARTER' ? 'Silver · 0.25%' : 'VIP Gold · 0%'}`}
            </span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--elev)' }}>
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${Math.max(4, tierProgressPct)}%`, backgroundColor: 'var(--ac)' }}
            />
          </div>
        </div>

        {/* Fees Saved & Smart Unlock (B9) */}
        <div className="flex items-center justify-between pt-1 text-[12px]" style={{ color: 'var(--tx2)' }}>
          <span>
            Fees saved:{' '}
            <strong className="tabular-nums" style={{ color: 'var(--ok)' }}>
              ${feeSavingsUsd.toFixed(2)}
            </strong>
          </span>
          <span>
            Unlocked:{' '}
            <strong className="tabular-nums" style={{ color: 'var(--tx)' }}>
              {unlockProgressPct === null
                ? 'Not started'
                : `${unlockedTransferableCru}/${totalCruBalance} (${unlockProgressPct.toFixed(0)}%)`}
            </strong>
          </span>
        </div>
      </div>

      {/* Fee Discount Calculator (B8) */}
      <div className="cru-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-[15px] font-semibold">{tr('bonuses.calculatorTitle')}</div>
          <span className="text-[13px] font-bold tabular-nums" style={{ color: 'var(--ac2)' }}>
            ${monthlyVolUsd.toLocaleString()}/mo
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={50000}
          step={500}
          value={monthlyVolUsd}
          onChange={(e) => setMonthlyVolUsd(Number(e.target.value))}
          className="w-full cru-slider"
        />
        <div className="grid grid-cols-2 gap-2.5 text-[12px]">
          <div className="p-3 rounded-[14px]" style={{ backgroundColor: 'var(--elev)' }}>
            <div style={{ color: 'var(--tx2)' }}>Silver · 500 CRU (0.25%)</div>
            <div className="text-[14px] font-bold mt-0.5 tabular-nums" style={{ color: 'var(--ok)' }}>
              Est. fee savings: ${silverAnnualSave.toFixed(0)}/yr
            </div>
          </div>
          <div className="p-3 rounded-[14px]" style={{ backgroundColor: 'var(--t1)' }}>
            <div style={{ color: 'var(--acfg)' }}>VIP Gold · 2,000 CRU (0%)</div>
            <div className="text-[14px] font-bold mt-0.5 tabular-nums" style={{ color: 'var(--acfg)' }}>
              Est. fee savings: ${vipGoldAnnualSave.toFixed(0)}/yr
            </div>
          </div>
        </div>
        <p className="text-[11px] leading-[16px]" style={{ color: 'var(--tx2)' }}>
          {tr('bonuses.calculatorDisclaimer')}
        </p>
      </div>

      {/* Your Referral Link (C20 & C21: middle truncation + main font with tabular-nums) */}
      <div className="cru-card p-4 space-y-2.5">
        <div className="text-[14px] font-semibold">{tr('bonuses.referralTitle')}</div>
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
            aria-label="Copy referral link"
            className="tap w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quests (matches s-Bonuses) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="text-[16px] font-bold">Quests</div>
          <span className="text-[13px]" style={{ color: 'var(--tx2)' }}>
            {quests.length} total
          </span>
        </div>
        {quests.map((q) => {
          const Icon = QUEST_ICONS[q.id] ?? Gift;
          const isDailyOnCooldown = Boolean(
            q.repeatable24h && q.lastClaimedAt && Date.now() - q.lastClaimedAt < 86_400_000
          );
          const isDone = (!q.repeatable24h && q.completed) || isDailyOnCooldown;
          return (
            <div key={q.id} className="cru-card p-3.5 flex items-center gap-3">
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
                <div className="text-[14px] font-semibold truncate">{q.title}</div>
                <div className="text-[12px] truncate mt-0.5" style={{ color: 'var(--tx2)' }}>
                  {q.description}
                </div>
              </div>
              <button
                disabled={isDone}
                onClick={() => claimQuest(q.id)}
                className="tap px-3 h-9 rounded-[12px] text-[12px] font-bold shrink-0 disabled:opacity-60"
                style={
                  isDone
                    ? { backgroundColor: 'var(--elev)', color: 'var(--tx2)' }
                    : { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                }
              >
                {isDailyOnCooldown ? 'Claimed · 24h' : isDone ? 'Claimed' : `+${q.rewardCru} CRU`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Anonymous Leaderboard */}
      <div className="cru-card p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-[15px] font-semibold">
          <Trophy className="w-4 h-4" style={{ color: 'var(--warn)' }} />
          Top $CRU Holders
        </div>
        <div className="space-y-1.5">
          {ANONYMOUS_LEADERBOARD.map((row) => (
            <div
              key={row.rank}
              className="flex items-center justify-between text-[13px] px-3 py-2 rounded-[12px]"
              style={{ backgroundColor: 'var(--elev)' }}
            >
              <div className="flex items-center gap-2.5">
                <span className="font-bold w-6" style={{ color: 'var(--ac2)' }}>
                  #{row.rank}
                </span>
                <span className="font-mono">{row.addr}</span>
              </div>
              <span className="font-semibold">{row.cru.toLocaleString()} CRU</span>
            </div>
          ))}
        </div>
      </div>

      {/* Explore Verified Ecosystem */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-[15px] font-semibold px-0.5">
          <Compass className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
          Verified Ecosystem
        </div>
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
              <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
                {d.category}
              </div>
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
