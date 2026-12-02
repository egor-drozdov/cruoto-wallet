import React from 'react';
import { Flame, Lock, ShieldCheck, ChevronRight, Sparkles } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { TierBadge } from '../TierBadge';
import { nextTier, progressToNext, tierFor } from '../../services/tiers';
import { countdownParts } from '../../services/questSchedule';
import { L } from '../../i18n';
import { useCountUp } from './useCountUp';
import { useQuests } from './useQuests';
import { useRewardsServer } from '../../services/rewardsSync';

export function countdownLabel(ms: number): string {
  const { n, unit } = countdownParts(ms);
  if (unit === 'd') return L('unlocks in {n} d', { n });
  if (unit === 'h') return L('unlocks in {n} h', { n });
  return L('unlocks in {n} min', { n });
}

interface Props {
  goTo: (tab: 'quests' | 'invite' | 'tiers') => void;
}

export const OverviewPanel: React.FC<Props> = ({ goTo }) => {
  const { totalCruBalance, effectiveCru } = useWallet();
  const { rows, streak, now } = useQuests();
  const server = useRewardsServer();
  const shown = useCountUp(totalCruBalance, 900, true);
  const tier = tierFor(effectiveCru);
  const next = nextTier(tier);
  const pct = progressToNext(effectiveCru, tier);

  const ready = rows.filter((r) => r.info.status === 'open').length;
  const upcoming = rows
    .filter((r) => r.info.status === 'locked' && r.info.at)
    .sort((a, b) => (a.info.at ?? 0) - (b.info.at ?? 0))[0];

  return (
    <div className="space-y-3">
      <div className="bn-hero cru-card p-5 space-y-4 anim-pop">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[12px] font-semibold opacity-80">{L('CRU points')}</div>
            <div className="text-[40px] leading-[44px] font-extrabold tracking-[-0.02em] tabular-nums mt-0.5">
              {Math.round(shown).toLocaleString('en-US')}
            </div>
          </div>
          <TierBadge tier={tier} size={52} />
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-[12px] font-semibold">
            <span>{tier.label}</span>
            <span className="opacity-80">{next ? next.label : L('Top tier')}</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,.2)' }}>
            <div className="h-full rounded-full bn-bar" style={{ width: `${Math.max(4, pct)}%`, background: '#c8f03c' }} />
          </div>
        </div>
      </div>

      {server.connected && server.me && (
        <div className="cru-card p-3.5 flex items-start gap-3 anim-pop">
          <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--ac2)' }} />
          <div className="min-w-0">
            <div className="text-[14px] font-bold">
              {L('On the server: {n} CRU points', { n: server.me.points.toLocaleString('en-US') })}
            </div>
            <div className="text-[12px] leading-[17px] mt-0.5" style={{ color: 'var(--tx2)' }}>
              {server.me.verified ? L('Phone confirmed.') : L('Phone not confirmed: open the bot and tap Rewards.')}{' '}
              {L('Server points come from the phone, invitations and the daily check-in. App quests are counted on this device for now.')}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <div className="cru-card p-3.5 anim-pop" style={{ animationDelay: '60ms' }}>
          <div className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
            <span className="bn-flame"><Flame className="w-4 h-4" style={{ color: '#ff8a1f' }} /></span>
            {L('Streak')}
          </div>
          <div className="text-[26px] font-extrabold tabular-nums mt-1">{streak}</div>
          <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>{L('days in a row')}</div>
        </div>
        <div className="cru-card p-3.5 anim-pop" style={{ animationDelay: '120ms' }}>
          <div className="flex items-center gap-1.5 text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
            <Lock className="w-4 h-4" style={{ color: 'var(--ac2)' }} />
            {L('Next unlock')}
          </div>
          {upcoming ? (
            <>
              <div className="text-[14px] font-bold leading-[18px] mt-1 line-clamp-2">{upcoming.def.title()}</div>
              <div className="text-[11px] mt-0.5 tabular-nums" style={{ color: 'var(--ac2)' }}>
                {countdownLabel((upcoming.info.at ?? now) - now)}
              </div>
            </>
          ) : (
            <div className="text-[13px] mt-1.5" style={{ color: 'var(--tx2)' }}>{L('Nothing locked')}</div>
          )}
        </div>
      </div>

      <button onClick={() => goTo('quests')} className="tap cru-card p-4 w-full flex items-center gap-3 text-left anim-pop" style={{ animationDelay: '180ms' }}>
        <div className="w-11 h-11 rounded-[14px] flex items-center justify-center" style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}>
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <div className="text-[15px] font-bold">{L('{n} quests ready', { n: ready })}</div>
          <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>{L('New ones unlock every few days')}</div>
        </div>
        <ChevronRight className="w-4 h-4" style={{ color: 'var(--tx2)' }} />
      </button>

      <div className="cru-card p-4 flex items-center gap-3 anim-pop" style={{ animationDelay: '240ms', border: '1.5px dashed var(--elev)' }}>
        <ShieldCheck className="w-6 h-6 shrink-0" style={{ color: 'var(--ac2)' }} />
        <div className="flex-1">
          <div className="text-[13px] font-bold">{L('Confirm you are human')}</div>
          <div className="text-[12px] leading-[16px]" style={{ color: 'var(--tx2)' }}>
            {L('Confirm you are human in the Telegram bot. Needed to claim CRU. Coming soon.')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button onClick={() => goTo('invite')} className="tap cru-card p-3.5 text-left">
          <div className="text-[14px] font-bold">{L('Invite friends')}</div>
          <div className="text-[11px] mt-0.5" style={{ color: 'var(--tx2)' }}>{L('Rewards start after the bot launch')}</div>
        </button>
        <button onClick={() => goTo('tiers')} className="tap cru-card p-3.5 text-left">
          <div className="text-[14px] font-bold">{L('Fee discounts')}</div>
          <div className="text-[11px] mt-0.5" style={{ color: 'var(--tx2)' }}>{L('See what each tier saves')}</div>
        </button>
      </div>
      <p className="text-[11px] leading-[16px] px-1" style={{ color: 'var(--tx2)' }}>
        {L('Points are a local preview. CRU is minted on TON and distributed as bonuses after the rewards bot launches. No promise of value.')}
      </p>
    </div>
  );
};
