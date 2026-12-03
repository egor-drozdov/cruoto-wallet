import React, { useState } from 'react';
import { Lock, Unlock, Info, FlaskConical, Copy, ShieldCheck } from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { BRAND_CONFIG } from '../config/brand';
import { nextTier, progressToNext, tierFor } from '../services/tiers';
import { TierBadge } from './TierBadge';
import { TierLadder } from './TierLadder';
import { CoinIcon } from './CoinIcon';
import { t as tr, L } from '../i18n';
import { copyWithToast } from '../utils/clipboard';

function formatLeft(ms: number): string {
  const days = Math.ceil(ms / 86_400_000);
  return tr('cru.unlocksIn', { d: days });
}

export const CruTab: React.FC = () => {
  const {
    totalCruBalance,
    availableCru,
    stakedCru,
    effectiveCru,
    stakes,
    stakeCru,
    unstakeCru,
    feeTier,
    showToast,
    requestWalletAction,
  } = useWallet();

  const [amount, setAmount] = useState('');
  const [lockDays, setLockDays] = useState<number>(BRAND_CONFIG.STAKING_LOCKS[1].days);

  const tier = tierFor(effectiveCru);
  const next = nextTier(tier);
  const pct = progressToNext(effectiveCru, tier);
  const deployed = BRAND_CONFIG.IS_CRU_DEPLOYED;
  const supply = BRAND_CONFIG.TOKEN_TOTAL_SUPPLY;

  const submitStake = () =>
    requestWalletAction(() => {
      const n = Number(amount);
      if (stakeCru(n, lockDays)) {
        showToast(tr('cru.stakeOk', { n: n.toLocaleString('en-US'), d: lockDays }));
        setAmount('');
      } else {
        showToast(tr('cru.stakeErr'));
      }
    });

  const facts: [string, string][] = [
    [tr('cru.fact.supply'), supply.toLocaleString('en-US')],
    [tr('cru.fact.pool'), `${BRAND_CONFIG.TOKEN_FAIR_LAUNCH_POOL_PCT}%`],
    [tr('cru.fact.quest'), `${BRAND_CONFIG.TOKEN_QUEST_FAUCET_PCT}% (${(supply * BRAND_CONFIG.TOKEN_QUEST_FAUCET_PCT / 100).toLocaleString('en-US')})`],
    [tr('cru.fact.burn'), tr('cru.fact.tba')],
    [tr('cru.fact.contract'), deployed ? BRAND_CONFIG.CRU_JETTON_MASTER ?? '' : tr('cru.fact.notDeployed')],
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">{tr('cru.title')}</h1>
        <span
          className="text-[11px] font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1"
          style={{ backgroundColor: deployed ? 'var(--t1)' : 'var(--elev)', color: deployed ? 'var(--ok)' : 'var(--tx2)' }}
        >
          {!deployed && <FlaskConical className="w-3 h-3" />}
          {deployed ? tr('bonuses.liveToken') : tr('cru.preview')}
        </span>
      </div>

      {/* Hero */}
      <div
        className={`cru-card p-5 space-y-4 ${tier.id === 'PLATINUM' ? 'platinum-border' : tier.vip ? 'vip-gold-border' : ''}`}
      >
        <div className="flex items-center gap-4">
          <CoinIcon symbol="CRU" size={56} />
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-medium" style={{ color: 'var(--tx2)' }}>
              {tr('cru.balance')}
            </div>
            <div className="text-[34px] leading-[40px] font-bold tracking-[-0.02em] tabular-nums">
              {totalCruBalance.toLocaleString('en-US')}
            </div>
          </div>
          <TierBadge tier={tier} size={52} />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          {(
            [
              [tr('cru.available'), availableCru.toLocaleString('en-US')],
              [tr('cru.staked'), stakedCru.toLocaleString('en-US')],
              [tr('cru.weight'), Math.round(effectiveCru).toLocaleString('en-US')],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="p-2.5 rounded-[14px]" style={{ backgroundColor: 'var(--elev)' }}>
              <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>{k}</div>
              <div className="text-[14px] font-bold tabular-nums mt-0.5">{v}</div>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-semibold">
              {feeTier.label} · {feeTier.swapFeePct.toFixed(2)}%
            </span>
            <span style={{ color: 'var(--tx2)' }}>
              {next
                ? tr('cru.toNext', { n: Math.max(0, Math.ceil(next.minCru - effectiveCru)).toLocaleString('en-US'), tier: next.label })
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
      </div>

      {/* Requirement for claiming (not implemented yet) */}
      <div className="cru-card p-4 flex items-start gap-3" style={{ border: '1.5px dashed var(--elev)' }}>
        <ShieldCheck className="w-6 h-6 shrink-0" style={{ color: 'var(--ac2)' }} />
        <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
          <div className="text-[13px] font-bold" style={{ color: 'var(--tx)' }}>{L('Confirm you are human')}</div>
          {L('Confirm you are human in the Telegram bot. Needed to claim CRU. Coming soon.')}{' '}
          {L('Staked CRU will multiply rewards earned from tasks. It pays no yield on its own.')}
        </div>
      </div>

      {/* Tiers */}
      <div className="space-y-2.5">
        <div className="text-[16px] font-bold px-0.5">{tr('cru.ladder')}</div>
        <TierLadder currentId={tier.id} effectiveCru={effectiveCru} />
      </div>

      {/* Staking (preview) */}
      <div className="cru-card p-4 space-y-3.5">
        <div className="flex items-center gap-2 text-[15px] font-bold">
          <Lock className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
          {tr('cru.stakeTitle')}
        </div>
        <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
          {tr('cru.stakeBody')}
        </p>
        <div className="grid grid-cols-3 gap-2">
          {BRAND_CONFIG.STAKING_LOCKS.map((l) => {
            const active = l.days === lockDays;
            return (
              <button
                key={l.days}
                onClick={() => setLockDays(l.days)}
                className="tap p-2.5 rounded-[14px] text-center"
                style={
                  active
                    ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                    : { backgroundColor: 'var(--elev)', color: 'var(--tx)' }
                }
              >
                <div className="text-[14px] font-bold">{tr('cru.days', { n: l.days })}</div>
                <div className="text-[11px] opacity-80">{tr('cru.multiplier', { x: l.multiplier })}</div>
              </button>
            );
          })}
        </div>
        <div className="flex gap-2">
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={tr('cru.stakeAmount')}
            className="flex-1 min-w-0 cru-input px-3.5 h-12 text-[16px] font-bold tabular-nums"
          />
          <button
            onClick={() => setAmount(String(availableCru))}
            className="tap px-3.5 h-12 rounded-[14px] text-[13px] font-semibold"
            style={{ backgroundColor: 'var(--surf)' }}
          >
            {tr('send.max')}
          </button>
        </div>
        <button
          disabled={!(Number(amount) > 0) || Number(amount) > availableCru}
          onClick={submitStake}
          className="tap w-full h-12 cru-btn-primary text-[15px] disabled:opacity-40"
        >
          {tr('cru.stakeBtn')}
        </button>

        <div className="pt-1 space-y-2">
          <div className="text-[13px] font-semibold">{tr('cru.activeStakes')}</div>
          {stakes.length === 0 ? (
            <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>{tr('cru.noStakes')}</div>
          ) : (
            stakes.map((s) => {
              const left = s.endsAt - Date.now();
              const ready = left <= 0;
              return (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-[14px]"
                  style={{ backgroundColor: 'var(--elev)' }}
                >
                  <div>
                    <div className="text-[14px] font-bold tabular-nums">
                      {s.amount.toLocaleString('en-US')} $CRU · {tr('cru.multiplier', { x: s.multiplier })}
                    </div>
                    <div className="text-[12px]" style={{ color: ready ? 'var(--ok)' : 'var(--tx2)' }}>
                      {ready ? tr('cru.readyToUnstake') : formatLeft(left)}
                    </div>
                  </div>
                  <button
                    disabled={!ready}
                    onClick={() => unstakeCru(s.id)}
                    className="tap px-3 h-9 rounded-[12px] text-[12px] font-bold inline-flex items-center gap-1 disabled:opacity-40"
                    style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}
                  >
                    {ready ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    {tr('cru.unstake')}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* About */}
      <div className="cru-card p-4 space-y-3.5">
        <div className="flex items-center gap-2 text-[15px] font-bold">
          <Info className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
          {tr('cru.aboutTitle')}
        </div>
        {(
          [
            ['cru.about.what.t', 'cru.about.what.b'],
            ['cru.about.not.t', 'cru.about.not.b'],
            ['cru.about.get.t', 'cru.about.get.b'],
            ['cru.about.status.t', deployed ? 'cru.about.status.live' : 'cru.about.status.b'],
          ] as const
        ).map(([t, b]) => (
          <div key={t}>
            <div className="text-[13px] font-semibold">{tr(t)}</div>
            <div className="text-[12px] leading-[17px] mt-0.5" style={{ color: 'var(--tx2)' }}>{tr(b)}</div>
          </div>
        ))}

        <div className="pt-1 space-y-1.5">
          <div className="text-[13px] font-semibold">{tr('cru.facts')}</div>
          {facts.map(([k, v]) => (
            <div key={k} className="flex items-start justify-between gap-3 text-[12px]">
              <span style={{ color: 'var(--tx2)' }}>{k}</span>
              <span className="font-semibold text-right break-all max-w-[60%] tabular-nums">{v}</span>
            </div>
          ))}
          {deployed && BRAND_CONFIG.CRU_JETTON_MASTER && (
            <button
              onClick={() => {
                copyWithToast(BRAND_CONFIG.CRU_JETTON_MASTER ?? '', tr('recv.copied'), L('Could not copy'), showToast);
              }}
              className="tap text-[12px] font-bold inline-flex items-center gap-1"
              style={{ color: 'var(--ac2)' }}
            >
              <Copy className="w-3.5 h-3.5" /> {tr('recv.copy')}
            </button>
          )}
          <p className="text-[11px] leading-[16px]" style={{ color: 'var(--tx2)' }}>{tr('cru.factsDisclaimer')}</p>
        </div>
      </div>
    </div>
  );
};
