import React from 'react';
import { X, Gift, Clock } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';

/**
 * Gift checks are not built yet. The earlier version made a random link with no money behind it and said
 * the gift was created, which could make a user believe they had sent a real gift. Until real gift checks
 * exist (funds held in a one-time wallet whose key travels in the link), this screen says so plainly.
 */
export const GiftEnvelope: React.FC = () => {
  const { closeModal, openModal } = useWallet();

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{L('Gift Check')}</h2>
        <button onClick={closeModal} aria-label={L('Close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="cru-card p-5 space-y-3 text-center">
        <div
          className="w-14 h-14 mx-auto rounded-[16px] flex items-center justify-center"
          style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}
        >
          <Gift className="w-7 h-7" />
        </div>
        <div className="inline-flex items-center gap-1.5 text-[12px] font-bold px-2.5 py-1 rounded-full" style={{ backgroundColor: 'var(--elev)', color: 'var(--tx2)' }}>
          <Clock className="w-3.5 h-3.5" /> {L('Coming soon')}
        </div>
        <p className="text-[14px] leading-[20px]">
          {L('Gift checks are not available yet. When they launch, the gift amount will be held in a separate one-time wallet and the link will let your friend claim it.')}
        </p>
        <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
          {L('For now you can send crypto to a friend directly with Send.')}
        </p>
      </div>

      <button
        onClick={() => openModal('send')}
        className="tap w-full h-[54px] cru-btn-primary text-[16px] inline-flex items-center justify-center gap-2"
      >
        {L('Open Send')}
      </button>
    </>
  );
};
