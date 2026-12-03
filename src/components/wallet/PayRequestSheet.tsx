import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';
import { pickStartParam } from './inviteParam';
import { parsePayParam } from '../../services/payLink';
import { setSendDraft } from '../../services/sendDraft';
import { Aura } from '../ui/Aura';

function startRequest() {
  const w = window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } } };
  return parsePayParam(pickStartParam(w.Telegram?.WebApp?.initDataUnsafe?.start_param, window.location.search));
}

/** Shown when the app was opened from a "Pay me" link: who asks, how much, then the normal Send sheet. */
export const PayRequestSheet: React.FC = () => {
  const { hasVault, isUnlocked, activeModal, openModal, tokens } = useWallet();
  const req = useMemo(startRequest, []);
  const [hidden, setHidden] = useState(false);
  if (!req || hidden || activeModal) return null;

  const price = tokens.find((t) => t.id === 'ton-native')?.priceUsd ?? 0;
  const usd = Number(req.amount) * price;

  const pay = () => {
    setSendDraft({ to: req.address, amount: req.amount, memo: req.comment || undefined });
    setHidden(true);
    openModal('send', true);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center anim-fade" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} role="dialog" aria-modal="true">
      <div
        className="w-full max-w-[430px] rounded-t-[32px] p-5 sheetin text-center"
        style={{ backgroundColor: 'var(--bg)', color: 'var(--tx)', paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto w-fit aura-pop">
          <Aura address={req.address} size={112} animated />
        </div>
        <div className="mt-4 text-[13px] font-semibold" style={{ color: 'var(--tx2)' }}>
          {L('You are asked to pay')}
        </div>
        <div className="mt-1 text-[40px] leading-[46px] font-extrabold tracking-[-0.02em] chip-in">{req.amount} TON</div>
        {price > 0 && (
          <div className="text-[13px] tabular-nums" style={{ color: 'var(--tx2)' }}>
            ≈ ${usd.toFixed(2)}
          </div>
        )}
        {req.comment && (
          <div className="mt-3 inline-block max-w-full px-3.5 py-2 rounded-[14px] text-[14px] chip-in break-words" style={{ backgroundColor: 'var(--surf)', animationDelay: '80ms' }}>
            «{req.comment}»
          </div>
        )}
        <div className="mt-3 text-[12px] tabular-nums break-all px-2" style={{ color: 'var(--tx2)' }}>
          {req.address}
        </div>
        <p className="mt-2 text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
          {L('Check the aura and the address with the person who sent the link. You confirm the transfer on the next screen.')}
        </p>

        <div className="mt-5 space-y-2">
          <button onClick={pay} className="tap cru-btn-primary w-full h-[54px] text-[16px] font-bold inline-flex items-center justify-center gap-2">
            <ArrowUpRight className="w-5 h-5" />
            {!hasVault ? L('Create wallet') : !isUnlocked ? L('Unlock and pay') : L('Go to payment')}
          </button>
          <button onClick={() => setHidden(true)} className="tap w-full h-11 text-[14px] font-semibold" style={{ color: 'var(--tx2)' }}>
            {L('Not now')}
          </button>
        </div>
      </div>
    </div>
  );
};
