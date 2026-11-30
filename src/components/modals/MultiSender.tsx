import React, { useState } from 'react';
import { X, Layers } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';

export const MultiSender: React.FC = () => {
  const { closeModal, activeAccount, feeTier, recordTx, showToast } = useWallet();
  const [multiCsv, setMultiCsv] = useState(
    'UQAbc1234567890exampleRecipientOne111111111111111, 10.0\nUQDef9876543210exampleRecipientTwo222222222222222, 10.0'
  );

  const rows = multiCsv
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const total = rows.reduce((s, r) => s + (Number(r.split(',')[1]) || 0), 0);
  const withFee = total * (1 + feeTier.multiSenderFeePct / 100);

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">Multi-Send</h2>
        <button onClick={closeModal} aria-label="Close" className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="cru-card px-4 py-3 flex items-center justify-between text-[13px]">
        <span style={{ color: 'var(--tx2)' }}>Routing fee ({feeTier.label})</span>
        <strong className="tabular-nums" style={{ color: feeTier.multiSenderFeePct === 0 ? 'var(--ok)' : 'var(--tx)' }}>
          {feeTier.multiSenderFeePct.toFixed(2)}%
        </strong>
      </div>

      <textarea
        rows={5}
        value={multiCsv}
        onChange={(e) => setMultiCsv(e.target.value)}
        placeholder="address, amount (one per line, up to 100)"
        className="w-full cru-input p-3.5 text-[12px] tabular-nums"
      />

      <div className="cru-card px-4 py-3 flex items-center justify-between text-[13px]">
        <span style={{ color: 'var(--tx2)' }}>
          {rows.length} addresses · total with fee
        </span>
        <strong className="text-[15px] tabular-nums">{withFee.toFixed(2)} USDT</strong>
      </div>

      <button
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
          showToast(`Simulated batch preview for ${rows.length} addresses.`);
          closeModal();
        }}
        className="tap w-full h-[54px] cru-btn-primary text-[16px] inline-flex items-center justify-center gap-2"
      >
        <Layers className="w-5 h-5" /> Review Batch
      </button>
    </>
  );
};
