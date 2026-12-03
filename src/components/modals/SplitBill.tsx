import React, { useState } from 'react';
import { X, Users } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';
import { copyWithToast } from '../../utils/clipboard';

/** USDT on TON (official Tether jetton master). */
const USDT_TON_MASTER = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';

export const SplitBill: React.FC = () => {
  const { closeModal, activeAccount, claimQuest, showToast } = useWallet();
  const [splitTotal, setSplitTotal] = useState('84');
  const [splitPeople, setSplitPeople] = useState('3');
  const [splitTitle, setSplitTitle] = useState(L('Dinner split'));
  const [splitLink, setSplitLink] = useState('');

  const people = Math.min(100, Math.max(1, Math.floor(Number(splitPeople) || 1)));
  const perPerson = Math.max(0, Number(splitTotal) || 0) / people;
  const canCreate = perPerson > 0 && Boolean(activeAccount?.tonAddress);

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{L('Split Bill')}</h2>
        <button onClick={closeModal} aria-label={L('Close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <input
        value={splitTitle}
        onChange={(e) => setSplitTitle(e.target.value)}
        placeholder={L('Bill description')}
        className="w-full cru-input px-3.5 h-12 text-[14px]"
      />

      <div className="grid grid-cols-2 gap-2.5">
        <div className="cru-card p-3.5">
          <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
            {L('Total (USDT)')}
          </div>
          <input
            type="number"
            value={splitTotal}
            onChange={(e) => setSplitTotal(e.target.value)}
            className="w-full bg-transparent text-[22px] font-bold outline-none mt-1 tabular-nums"
          />
        </div>
        <div className="cru-card p-3.5">
          <div className="text-[12px]" style={{ color: 'var(--tx2)' }}>
            {L('People')}
          </div>
          <input
            type="number"
            value={splitPeople}
            min={1}
            max={100}
            onChange={(e) => setSplitPeople(e.target.value)}
            className="w-full bg-transparent text-[22px] font-bold outline-none mt-1 tabular-nums"
          />
        </div>
      </div>

      <div className="cru-card p-4 flex items-center justify-between">
        <span className="text-[14px]" style={{ color: 'var(--tx2)' }}>
          {L('Each person pays')}
        </span>
        <span className="text-[20px] font-bold tabular-nums" style={{ color: 'var(--ok)' }}>
          {perPerson.toFixed(2)} USDT
        </span>
      </div>

      <button
        disabled={!canCreate}
        onClick={() => {
          // A standard TON payment link: any TON wallet (Tonkeeper, Wallet in Telegram) opens it
          // with the recipient, the USDT amount and the note already filled in.
          const units = Math.round(perPerson * 1e6);
          const url = `ton://transfer/${activeAccount?.tonAddress ?? ''}?jetton=${USDT_TON_MASTER}&amount=${units}&text=${encodeURIComponent(splitTitle.slice(0, 120))}`;
          setSplitLink(url);
          claimQuest('gift-split');
          showToast(L('Payment link ready'));
        }}
        className="tap w-full h-[54px] cru-btn-primary text-[16px] inline-flex items-center justify-center gap-2 disabled:opacity-40"
      >
        <Users className="w-5 h-5" /> {L('Create payment link')}
      </button>

      {splitLink && (
        <div className="space-y-2">
        <div className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
          {L('Each person opens this link in their TON wallet and pays {amount} USDT to your TON address. Check incoming payments in your history.', { amount: perPerson.toFixed(2) })}
        </div>
        <button
          onClick={() => {
            copyWithToast(splitLink, L('Link copied'), L('Could not copy'), showToast);
          }}
          className="tap w-full h-11 cru-btn-outline text-[14px]"
        >
          {L('Copy payment link')}
        </button>
        </div>
      )}
    </>
  );
};
