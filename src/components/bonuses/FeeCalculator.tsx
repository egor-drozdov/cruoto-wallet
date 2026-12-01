import React, { useState } from 'react';
import { useWallet } from '../../context/WalletContext';
import { TierBadge } from '../TierBadge';
import { TIER_LIST, annualFeeUsd, tierFor, type Tier } from '../../services/tiers';
import { formatCurrency } from '../../services/blockchainRpc';
import { BRAND_CONFIG } from '../../config/brand';
import { t as tr, L } from '../../i18n';
import { useCountUp } from './useCountUp';

export const FeeCalculator: React.FC = () => {
  const { effectiveCru, currency } = useWallet();
  const [vol, setVol] = useState(5000);
  const mine = tierFor(effectiveCru);
  const [selId, setSelId] = useState<Tier['id']>(mine.id);
  const sel = TIER_LIST.find((t) => t.id === selId) ?? mine;

  const base = annualFeeUsd(vol, BRAND_CONFIG.FEE_TIERS.STARTER);
  const fee = annualFeeUsd(vol, sel);
  const feeShown = useCountUp(fee, 650);
  const savedShown = useCountUp(base - fee, 650);
  const volShown = useCountUp(vol, 250);
  const platinum = sel.id === 'PLATINUM';

  return (
    <div className="cru-card p-4 space-y-3.5">
      <div className="flex items-center justify-between">
        <div className="text-[15px] font-bold">{tr('bonuses.calculatorTitle')}</div>
        <span className="text-[13px] font-bold tabular-nums" style={{ color: 'var(--ac2)' }}>
          {formatCurrency(Math.round(volShown / 50) * 50, currency)}{tr('bonuses.perMonth')}
        </span>
      </div>
      <input
        type="range" min={500} max={100000} step={500} value={vol}
        onChange={(e) => setVol(Number(e.target.value))}
        className="w-full cru-slider" aria-label={tr('bonuses.calc.monthly')}
      />

      <div className="grid grid-cols-4 gap-1.5">
        {TIER_LIST.map((t) => {
          const on = t.id === selId;
          return (
            <button
              key={t.id}
              onClick={() => setSelId(t.id)}
              className="tap py-2 rounded-[12px] text-[12px] font-bold transition-all duration-300"
              style={on ? { backgroundColor: 'var(--ac2)', color: '#fff', transform: 'translateY(-1px)' } : { backgroundColor: 'var(--elev)', color: 'var(--tx)' }}
              aria-pressed={on}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div
        key={sel.id}
        className={`anim-pop rounded-[18px] p-4 flex items-center gap-3 ${platinum ? 'bn-shine platinum-border' : ''}`}
        style={{ backgroundColor: 'var(--t1)' }}
      >
        <TierBadge tier={sel} size={52} />
        <div className="flex-1 min-w-0">
          <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>{sel.label} · {sel.swapFeePct.toFixed(2)}%</div>
          <div className="text-[26px] leading-[30px] font-extrabold tabular-nums">{formatCurrency(feeShown, currency)}</div>
          <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>{L('interface fee per year')}</div>
        </div>
        <div className="text-right">
          <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>{L('You save')}</div>
          <div className="text-[16px] font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
            {savedShown > 0.5 ? `−${formatCurrency(savedShown, currency)}` : tr('bonuses.calc.base')}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {TIER_LIST.map((t) => {
          const f = annualFeeUsd(vol, t);
          const w = base > 0 ? Math.max(3, (f / base) * 100) : 3;
          const on = t.id === selId;
          return (
            <button key={t.id} onClick={() => setSelId(t.id)} className={`bn-row tap w-full text-left ${on ? 'sel' : ''}`}>
              <div className="flex justify-between text-[12px] mb-1">
                <span className="font-semibold">{t.label}</span>
                <span className="tabular-nums" style={{ color: 'var(--tx2)' }}>{formatCurrency(f, currency)}</span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--elev)' }}>
                <div
                  className={`h-full rounded-full bn-bar ${t.id === 'PLATINUM' ? 'bn-shine' : ''}`}
                  style={{ width: `${w}%`, background: on ? 'linear-gradient(90deg, var(--ac), var(--ac2))' : 'var(--ac2)', opacity: on ? 1 : 0.45 }}
                />
              </div>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] leading-[16px]" style={{ color: 'var(--tx2)' }}>
        {tr('bonuses.calc.how')} {tr('bonuses.calculatorDisclaimer')}
      </p>
    </div>
  );
};
