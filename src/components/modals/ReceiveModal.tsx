import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Copy, Share2 } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';

export const ReceiveModal: React.FC = () => {
  const { closeModal, activeAccount, showToast } = useWallet();
  const [receiveChain, setReceiveChain] = useState<'TON' | 'EVM'>('TON');
  const [merchantMode, setMerchantMode] = useState(false);
  const [invoiceUsd, setInvoiceUsd] = useState('25');
  const [invoiceNote, setInvoiceNote] = useState('Order #1042');

  const addr =
    receiveChain === 'TON'
      ? activeAccount?.tonAddress ?? 'Create wallet to generate your TON W5 address'
      : activeAccount?.evmAddress ?? 'Create wallet to generate your EVM address';
  const qrPayload = merchantMode
    ? `ton://transfer/${addr}?amount=${Math.round((Number(invoiceUsd) || 1) * 1e6)}&text=${encodeURIComponent(invoiceNote)}`
    : addr;

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{merchantMode ? 'Cruoto Pay' : 'Receive'}</h2>
        <button onClick={closeModal} aria-label="Close" className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[14px]" style={{ backgroundColor: 'var(--surf)' }}>
        <button
          onClick={() => setMerchantMode(false)}
          className="tap py-2 rounded-[11px] text-[13px] font-semibold"
          style={!merchantMode ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' } : { color: 'var(--tx2)' }}
        >
          Standard Address
        </button>
        <button
          onClick={() => setMerchantMode(true)}
          className="tap py-2 rounded-[11px] text-[13px] font-semibold"
          style={merchantMode ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' } : { color: 'var(--tx2)' }}
        >
          Cruoto Pay Merchant
        </button>
      </div>

      <div className="flex gap-2">
        {(['TON', 'EVM'] as const).map((c) => (
          <button
            key={c}
            onClick={() => setReceiveChain(c)}
            className="tap flex-1 h-10 rounded-[12px] text-[13px] font-semibold"
            style={
              receiveChain === c
                ? { backgroundColor: 'var(--ac2)', color: '#ffffff' }
                : { backgroundColor: 'var(--surf)', color: 'var(--tx2)' }
            }
          >
            {c === 'TON' ? 'TON (W5)' : 'EVM (ETH / Base / Arb)'}
          </button>
        ))}
      </div>

      {merchantMode && (
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            value={invoiceUsd}
            onChange={(e) => setInvoiceUsd(e.target.value)}
            placeholder="Invoice USD"
            className="cru-input px-3 h-11 text-[14px] font-semibold tabular-nums"
          />
          <input
            value={invoiceNote}
            onChange={(e) => setInvoiceNote(e.target.value)}
            placeholder="Order #1042"
            className="cru-input px-3 h-11 text-[14px]"
          />
        </div>
      )}

      <div className="cru-card p-5 flex flex-col items-center space-y-4">
        <div className="p-4 rounded-[20px] bg-white">
          <QRCodeSVG value={qrPayload} size={184} />
        </div>
        {merchantMode && (
          <div className="text-center">
            <div className="text-[20px] font-bold tabular-nums">{invoiceUsd || '0'} USDT</div>
            <div className="text-[13px]" style={{ color: 'var(--tx2)' }}>
              {invoiceNote} · Waiting for payment…
            </div>
          </div>
        )}
        <div className="text-[12px] tabular-nums break-all text-center px-2" style={{ color: 'var(--tx2)' }}>
          {addr}
        </div>
        <div className="w-full grid grid-cols-2 gap-2">
          <button
            onClick={() => {
              navigator.clipboard.writeText(addr);
              showToast('Address copied!');
            }}
            className="tap h-12 cru-btn-primary text-[14px] inline-flex items-center justify-center gap-1.5"
          >
            <Copy className="w-4 h-4" /> Copy
          </button>
          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: 'Cruoto Wallet Address', text: addr }).catch(() => {});
              } else {
                navigator.clipboard.writeText(qrPayload);
                showToast('Payment link copied!');
              }
            }}
            className="tap h-12 cru-btn-outline text-[14px] inline-flex items-center justify-center gap-1.5"
          >
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </div>
    </>
  );
};
