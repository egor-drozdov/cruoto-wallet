import React, { useState } from 'react';
import { X, Download, Share2 } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { formatCurrency } from '../../services/blockchainRpc';
import { downloadPnlShareCard, exportPortfolioCsv, exportPortfolioPdf } from '../../services/soundAndExport';
import type { ChartTimeframe } from '../../types/wallet';
import { L } from '../../i18n';

export const PortfolioAnalytics: React.FC = () => {
  const {
    closeModal,
    tokens,
    txs,
    activeAccount,
    currency,
    privacyMode,
    totalPortfolioUsd,
    feeTier,
    feeSavingsUsd,
  } = useWallet();

  const [analyticsTf, setAnalyticsTf] = useState<ChartTimeframe>('1M');

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{L('Analytics')}</h2>
        <button onClick={closeModal} aria-label={L('Close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex gap-1.5">
        {(['24H', '1W', '1M', '3M', '6M', '1Y'] as ChartTimeframe[]).map((t) => (
          <button
            key={t}
            onClick={() => setAnalyticsTf(t)}
            className="tap flex-1 py-1.5 rounded-[10px] text-[12px] font-semibold"
            style={
              analyticsTf === t
                ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' }
                : { backgroundColor: 'var(--surf)', color: 'var(--tx2)' }
            }
          >
            {t}
          </button>
        ))}
      </div>

      <div className="cru-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[13px]" style={{ color: 'var(--tx2)' }}>
            Portfolio ({analyticsTf})
          </span>
          <strong className="text-[20px] font-bold tabular-nums">
            {formatCurrency(totalPortfolioUsd, currency, privacyMode)}
          </strong>
        </div>
        <div className="space-y-2.5">
          {tokens.slice(0, 5).map((t, idx) => {
            const val = t.balance * t.priceUsd;
            const pct = totalPortfolioUsd > 0 ? Math.min(100, Math.max(0, (val / totalPortfolioUsd) * 100)) : 0;
            const barColors = ['var(--ac)', 'var(--ac2)', '#1aa37a', '#0098ea', 'var(--coral)'];
            return (
              <div key={t.id} className="space-y-1 text-[12px] tabular-nums">
                <div className="flex justify-between">
                  <span className="font-semibold">
                    {t.symbol} · {t.chain}
                  </span>
                  <span style={{ color: 'var(--tx2)' }}>
                    {pct.toFixed(0)}% · {formatCurrency(val, currency, privacyMode)}
                  </span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--elev)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.max(3, pct)}%`, backgroundColor: barColors[idx % barColors.length] }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="cru-card p-4 flex items-center justify-between">
        <div>
          <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
            {L('Fees saved with $CRU')}
          </div>
          <div className="text-[18px] font-bold mt-0.5 tabular-nums" style={{ color: 'var(--ok)' }}>
            {formatCurrency(feeSavingsUsd, currency)}
          </div>
        </div>
        <span
          className="px-3 py-1 rounded-full text-[12px] font-semibold"
          style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}
        >
          {feeTier.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => exportPortfolioCsv(tokens, txs)}
          className="tap h-11 cru-btn-secondary text-[13px] inline-flex items-center justify-center gap-1.5"
        >
          <Download className="w-4 h-4" /> CSV
        </button>
        <button
          onClick={() =>
            exportPortfolioPdf(tokens, txs, activeAccount?.tonAddress ?? '', activeAccount?.evmAddress ?? '')
          }
          className="tap h-11 cru-btn-secondary text-[13px] inline-flex items-center justify-center gap-1.5"
        >
          <Download className="w-4 h-4" /> PDF
        </button>
      </div>

      <button
        onClick={() =>
          downloadPnlShareCard({
            title: `${L('Portfolio')} · ${analyticsTf}`,
            subtitle: `${feeTier.label} Tier · Saved $${feeSavingsUsd.toFixed(2)} with $CRU`,
            pnlPct: '+4.8%',
            valueText: `Total: ${formatCurrency(totalPortfolioUsd, currency, privacyMode)}`,
            referralUrl: `${window.location.origin}/?ref=${activeAccount?.tonAddress ?? 'CRUOTO'}`,
            isVipGold: feeTier.vip,
          })
        }
        className="tap w-full h-[52px] cru-btn-primary text-[15px] inline-flex items-center justify-center gap-2"
      >
        <Share2 className="w-4 h-4" /> {L('Generate PnL Card')}
      </button>
    </>
  );
};
