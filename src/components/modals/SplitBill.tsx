import React, { useState } from 'react';
import { X, Users } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';

export const SplitBill: React.FC = () => {
  const { closeModal, activeAccount, claimQuest, showToast } = useWallet();
  const [splitTotal, setSplitTotal] = useState('84');
  const [splitPeople, setSplitPeople] = useState('3');
  const [splitTitle, setSplitTitle] = useState(L('Dinner split'));
  const [splitLink, setSplitLink] = useState('');

  const perPerson = (Number(splitTotal) || 0) / Math.max(1, Number(splitPeople) || 1);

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
            {L('Total (USD)')}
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
          ${perPerson.toFixed(2)} USDT
        </span>
      </div>

      <button
        onClick={() => {
          const url = `${window.location.origin}/#split=${encodeURIComponent(splitTitle)}&share=${perPerson.toFixed(2)}&to=${activeAccount?.tonAddress ?? ''}`;
          setSplitLink(url);
          claimQuest('gift-split');
          showToast(L('Split Bill link ready!'));
        }}
        className="tap w-full h-[54px] cru-btn-primary text-[16px] inline-flex items-center justify-center gap-2"
      >
        <Users className="w-5 h-5" /> {L('Send requests')}
      </button>

      {splitLink && (
        <button
          onClick={() => {
            navigator.clipboard.writeText(splitLink);
            showToast(L('Link copied'));
          }}
          className="tap w-full h-11 cru-btn-outline text-[14px]"
        >
          {L('Copy Shareable Link')}
        </button>
      )}
    </>
  );
};
