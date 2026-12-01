import React from 'react';
import { X, Zap, ExternalLink } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';

export const MiniExplorer: React.FC = () => {
  const { closeModal, selectedTx, updateTxStatus, showToast } = useWallet();
  if (!selectedTx) return null;

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{L('Transaction')}</h2>
        <button onClick={closeModal} aria-label={L('Close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="text-center py-2">
        <div className="text-[30px] font-bold tabular-nums">
          {selectedTx.amount} {selectedTx.symbol}
        </div>
        <span
          className="inline-flex mt-1.5 px-3 py-1 rounded-full text-[12px] font-semibold uppercase"
          style={{
            backgroundColor: selectedTx.status === 'confirmed' ? 'var(--t1)' : 'var(--elev)',
            color: selectedTx.status === 'confirmed' ? 'var(--ok)' : 'var(--warn)',
          }}
        >
          {selectedTx.status}
        </span>
      </div>

      <div className="cru-card p-4 space-y-2.5 text-[13px]">
        <div className="flex justify-between">
          <span style={{ color: 'var(--tx2)' }}>{L('Chain')}</span>
          <span className="font-semibold">{selectedTx.chain}</span>
        </div>
        <div className="flex justify-between">
          <span style={{ color: 'var(--tx2)' }}>{L('Hash')}</span>
          <span className="tabular-nums text-[12px]">{selectedTx.hash.slice(0, 14)}…</span>
        </div>
        <div className="flex justify-between">
          <span style={{ color: 'var(--tx2)' }}>{L('Network fee')}</span>
          <span className="font-semibold tabular-nums">
            {selectedTx.networkFeeNative} {selectedTx.networkFeeSymbol}
          </span>
        </div>
        {selectedTx.dexRoute && (
          <div className="flex justify-between">
            <span style={{ color: 'var(--tx2)' }}>{L('Route')}</span>
            <span className="font-semibold">{selectedTx.dexRoute}</span>
          </div>
        )}
        {selectedTx.chain === 'TON' && (
          <div
            className="p-2.5 rounded-[12px] text-[12px] font-medium"
            style={{ backgroundColor: 'var(--t1)', color: 'var(--ok)' }}
          >
            {L('Excess TON gas (0xd53276db) is automatically refunded.')}
          </div>
        )}
      </div>

      {selectedTx.chain !== 'TON' && selectedTx.status === 'pending' && (
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              updateTxStatus(selectedTx.id, 'confirmed');
              showToast(L('Speed-Up tx broadcast (+15% gas, same nonce).'));
              closeModal();
            }}
            className="tap h-11 cru-btn-primary text-[13px] inline-flex items-center justify-center gap-1"
          >
            <Zap className="w-4 h-4" /> {L('Speed Up')}
          </button>
          <button
            onClick={() => {
              updateTxStatus(selectedTx.id, 'failed');
              showToast(L('Cancel replacement tx sent (same nonce).'));
              closeModal();
            }}
            className="tap h-11 rounded-[14px] text-[13px] font-semibold"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--bad) 14%, transparent)',
              color: 'var(--bad)',
            }}
          >
            {L('Cancel')}
          </button>
        </div>
      )}

      <a
        href={
          selectedTx.chain === 'TON'
            ? `https://tonviewer.com/transaction/${selectedTx.hash}`
            : selectedTx.chain === 'BASE'
            ? `https://basescan.org/tx/${selectedTx.hash}`
            : selectedTx.chain === 'ARBITRUM'
            ? `https://arbiscan.io/tx/${selectedTx.hash}`
            : `https://etherscan.io/tx/${selectedTx.hash}`
        }
        target="_blank"
        rel="noreferrer"
        className="tap w-full h-12 cru-btn-outline text-[14px] inline-flex items-center justify-center gap-1.5"
      >
        {L('Open External Explorer')} <ExternalLink className="w-4 h-4" />
      </a>
    </>
  );
};
