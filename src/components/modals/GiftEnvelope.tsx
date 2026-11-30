import React, { useState } from 'react';
import { X, AlertTriangle, Gift } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';

export const GiftEnvelope: React.FC = () => {
  const { closeModal, claimQuest, showToast } = useWallet();
  const [giftAmount, setGiftAmount] = useState('5.00');
  const [giftNote, setGiftNote] = useState('Happy Birthday!');
  const [generatedGiftLink, setGeneratedGiftLink] = useState('');

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">Gift Check</h2>
        <button onClick={closeModal} aria-label="Close" className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="cru-card p-4 space-y-3">
        <div className="space-y-1">
          <label className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
            Amount (USDT)
          </label>
          <input
            type="number"
            value={giftAmount}
            onChange={(e) => setGiftAmount(e.target.value)}
            className="w-full bg-transparent text-[28px] font-bold outline-none tabular-nums"
          />
        </div>
        <input
          value={giftNote}
          onChange={(e) => setGiftNote(e.target.value)}
          placeholder="Gift note"
          className="w-full cru-input px-3.5 h-11 text-[13px]"
        />
      </div>

      <div
        className="p-3.5 rounded-[16px] flex items-start gap-2.5 text-[12px]"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))',
          color: 'var(--warn)',
        }}
      >
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <div className="font-bold">Expires in 72 hours</div>
          <div className="mt-0.5">
            Claim key stays strictly in the URL #hash. Unclaimed funds return to your wallet after 72h.
          </div>
        </div>
      </div>

      <button
        onClick={() => {
          const hashKey = Array.from(crypto.getRandomValues(new Uint8Array(12)))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
          const link = `${window.location.origin}/#gift=${hashKey}&amt=${giftAmount}&exp=72h`;
          setGeneratedGiftLink(link);
          claimQuest('gift-split');
          showToast('Non-custodial #hash Gift Envelope created!');
        }}
        className="tap w-full h-[54px] cru-btn-primary text-[16px] inline-flex items-center justify-center gap-2"
      >
        <Gift className="w-5 h-5" /> Create Gift Envelope
      </button>

      {generatedGiftLink && (
        <div className="cru-card p-3.5 space-y-2.5 text-[12px] tabular-nums break-all">
          <div style={{ color: 'var(--tx2)' }}>{generatedGiftLink}</div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(generatedGiftLink);
              showToast('Link copied');
            }}
            className="tap w-full h-10 cru-btn-secondary text-[13px]"
          >
            Copy Telegram Gift Link
          </button>
        </div>
      )}
    </>
  );
};
