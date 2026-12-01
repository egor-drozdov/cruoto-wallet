import React, { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';

const KEY = 'cruoto_weakpin_hide_v1';

function isHidden(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/** Popup shown after unlocking with a weak PIN. "Don't show again" is remembered on this device. */
export const WeakPinModal: React.FC = () => {
  const { isUnlocked, weakPinWarning, dismissWeakPinWarning, openModal, activeModal } = useWallet();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isUnlocked && weakPinWarning && !isHidden()) setOpen(true);
    else setOpen(false);
  }, [isUnlocked, weakPinWarning]);

  if (!open || activeModal) return null;

  const later = () => {
    setOpen(false);
    dismissWeakPinWarning();
  };
  const never = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      // ignore: the popup may show again next time
    }
    later();
  };
  const strengthen = () => {
    later();
    openModal('settings');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 anim-fade"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={later}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="anim-pop w-full max-w-[400px] rounded-[28px] p-6 shadow-2xl text-center"
        style={{ backgroundColor: 'var(--sheet)', color: 'var(--tx)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-16 h-16 rounded-[22px] mx-auto flex items-center justify-center art-float"
          style={{ backgroundColor: 'color-mix(in srgb, var(--warn) 18%, var(--surf))', color: 'var(--warn)' }}
        >
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h3 className="mt-4 text-[21px] leading-[26px] font-bold">{L('Your PIN is easy to guess')}</h3>
        <p className="mt-2 text-[14px] leading-[20px]" style={{ color: 'var(--tx2)' }}>
          {L('A longer password protects your wallet if someone gets hold of your phone.')}
        </p>
        <div className="mt-5 space-y-2">
          <button onClick={strengthen} className="tap w-full h-12 cru-btn-primary text-[15px] font-bold">
            {L('Change PIN')}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={later} className="tap h-11 cru-btn-secondary text-[13px] font-semibold">
              {L('Later')}
            </button>
            <button onClick={never} className="tap h-11 cru-btn-secondary text-[13px] font-semibold">
              {L("Don't show again")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
