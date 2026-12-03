import React, { useState } from 'react';
import { X, Layers } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';
import { classifyAddress, addressChecksumOk } from '../../services/addressing';

export const MultiSender: React.FC = () => {
  const { closeModal, activeAccount, feeTier, recordTx, showToast } = useWallet();
  const [multiCsv, setMultiCsv] = useState('');

  const rows = multiCsv
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  // Each line must be a TON address and a positive amount; anything else is counted as an error.
  const parsed = rows.map((r) => {
    const [addr = '', amt = ''] = r.split(/[,;\s]+/);
    const amount = Number(amt);
    return { ok: classifyAddress(addr) === 'TON' && addressChecksumOk(addr) && Number.isFinite(amount) && amount > 0, amount };
  });
  const bad = parsed.filter((p) => !p.ok).length;
  const total = parsed.reduce((s, p) => s + (p.ok ? p.amount : 0), 0);
  const canReview = rows.length > 0 && rows.length <= 100 && bad === 0;
  const withFee = total * (1 + feeTier.multiSenderFeePct / 100);

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{L('Multi-Send')}</h2>
        <button onClick={closeModal} aria-label={L('Close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="cru-card px-4 py-3 flex items-center justify-between text-[13px]">
        <span style={{ color: 'var(--tx2)' }}>{L('Interface fee ({tier})', { tier: feeTier.label })}</span>
        <strong className="tabular-nums" style={{ color: feeTier.multiSenderFeePct === 0 ? 'var(--ok)' : 'var(--tx)' }}>
          {feeTier.multiSenderFeePct.toFixed(2)}%
        </strong>
      </div>

      <textarea
        rows={5}
        value={multiCsv}
        onChange={(e) => setMultiCsv(e.target.value)}
        placeholder={L('address, amount (one per line, up to 100)')}
        className="w-full cru-input p-3.5 text-[12px] tabular-nums"
      />

      {bad > 0 && (
        <div role="alert" className="text-[12px] font-semibold" style={{ color: 'var(--bad)' }}>
          {L('{n} lines are not a TON address with an amount. Use: address, amount', { n: bad })}
        </div>
      )}
      <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
        {L('Preview only: batch sending is not live yet, nothing is sent.')}
      </div>

      <div className="cru-card px-4 py-3 flex items-center justify-between text-[13px]">
        <span style={{ color: 'var(--tx2)' }}>
          {L('{n} addresses · total with fee', { n: rows.length - bad })}
        </span>
        <strong className="text-[15px] tabular-nums">{withFee.toFixed(2)} USDT</strong>
      </div>

      <button
        disabled={!canReview}
        onClick={() => {
          recordTx({
            hash: `SIM-MS-${Date.now().toString(36).toUpperCase()}`,
            type: 'multisend',
            chain: 'TON',
            status: 'simulated',
            from: activeAccount?.tonAddress ?? '',
            to: `${rows.length} recipients`,
            symbol: 'USDT',
            amount: total,
            usdValue: total,
            networkFeeNative: 0,
            networkFeeSymbol: 'TON',
            networkFeeUsd: 0,
            interfaceFeeUsd: total * (feeTier.multiSenderFeePct / 100),
          });
          showToast(L('Simulated batch preview for {n} addresses.', { n: rows.length }));
          closeModal();
        }}
        className="tap w-full h-[54px] cru-btn-primary text-[16px] inline-flex items-center justify-center gap-2 disabled:opacity-40"
      >
        <Layers className="w-5 h-5" /> {L('Review Batch')}
      </button>
    </>
  );
};
