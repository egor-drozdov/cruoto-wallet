import React, { useEffect, useMemo, useState } from 'react';
import { Gift, Check, Loader2 } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';
import { pickStartParam } from './inviteParam';
import { checkBalanceTon, checkWallet, isCheckSeen, markCheckSeen, parseCheckParam, CHECK_EMPTY_TON } from '../../services/chains/tonCheck';

type Phase = 'loading' | 'ready' | 'empty' | 'error' | 'claiming' | 'done';

function startSeed(): Uint8Array | null {
  const w = window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } } };
  return parseCheckParam(pickStartParam(w.Telegram?.WebApp?.initDataUnsafe?.start_param, window.location.search));
}

/** Shown when the app was opened from a crypto-check link: lets the person move the TON to their own wallet. */
export const CheckClaim: React.FC = () => {
  const { hasVault, isUnlocked, activeAccount, activeModal, openModal, tokens, sweepTonCheck, showToast } = useWallet();
  const seed = useMemo(startSeed, []);
  const address = useMemo(() => (seed ? checkWallet(seed).address : null), [seed]);
  const [hidden, setHidden] = useState(() => !address || isCheckSeen(address));
  const [phase, setPhase] = useState<Phase>('loading');
  const [amount, setAmount] = useState(0);
  const price = tokens.find((t) => t.id === 'ton-native')?.priceUsd ?? 0;

  useEffect(() => {
    if (!address || hidden) return;
    let alive = true;
    checkBalanceTon(address).then(
      (b) => {
        if (!alive) return;
        // What arrives is the balance minus the small fee for sending it on.
        setAmount(Math.max(0, b - CHECK_EMPTY_TON));
        setPhase(b > CHECK_EMPTY_TON ? 'ready' : 'empty');
      },
      () => alive && setPhase('error'),
    );
    return () => {
      alive = false;
    };
  }, [address, hidden]);

  if (hidden || !seed || !address || activeModal) return null;

  const close = (forever: boolean) => {
    if (forever) markCheckSeen(address);
    setHidden(true);
  };

  const claim = async () => {
    setPhase('claiming');
    try {
      await sweepTonCheck(seed, amount, price);
      markCheckSeen(address);
      setPhase('done');
    } catch (e) {
      showToast(e instanceof Error ? e.message : L('Could not claim the check'));
      setPhase('ready');
    }
  };

  const shown = amount.toFixed(amount >= 10 ? 2 : 3).replace(/\.?0+$/, '');

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} role="dialog" aria-modal="true">
      <div
        className="w-full max-w-[430px] rounded-t-[32px] p-5 sheetin text-center"
        style={{ backgroundColor: 'var(--bg)', color: 'var(--tx)', paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="intro-stage relative mx-auto w-[120px] h-[120px] rounded-[32px] flex items-center justify-center">
          {phase === 'done' ? <Check className="w-14 h-14 text-white stroke-[2.5]" /> : <Gift className="w-14 h-14 text-white" />}
        </div>

        {phase === 'loading' && (
          <p className="mt-5 text-[15px] inline-flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" /> {L('Checking the check...')}
          </p>
        )}
        {phase === 'error' && <p className="mt-5 text-[15px]">{L('Network unavailable. Try again in a minute.')}</p>}
        {phase === 'empty' && (
          <>
            <h2 className="mt-5 text-[22px] font-extrabold">{L('This check is empty right now')}</h2>
            <p className="mt-2 text-[14px]" style={{ color: 'var(--tx2)' }}>
              {L('It has been claimed or taken back. If it was created just now, open the link again in a minute.')}
            </p>
          </>
        )}
        {(phase === 'ready' || phase === 'claiming') && (
          <>
            <div className="mt-5 text-[13px] font-semibold" style={{ color: 'var(--tx2)' }}>
              {L('You have a crypto check')}
            </div>
            <div className="mt-1 text-[40px] leading-[46px] font-extrabold tracking-[-0.02em] chip-in">{shown} TON</div>
            <p className="mt-2 text-[13px] leading-[19px]" style={{ color: 'var(--tx2)' }}>
              {!hasVault
                ? L('Create a wallet: it takes a minute, and the check will wait for you here.')
                : !isUnlocked
                ? L('Unlock your wallet to receive the money.')
                : L('The money goes to your wallet {a}.', { a: `${activeAccount?.tonAddress.slice(0, 4)}…${activeAccount?.tonAddress.slice(-4)}` })}
            </p>
          </>
        )}
        {phase === 'done' && (
          <>
            <h2 className="mt-5 text-[22px] font-extrabold">{L('The money is on its way')}</h2>
            <p className="mt-2 text-[14px]" style={{ color: 'var(--tx2)' }}>
              {L('It reaches your wallet in a few seconds.')}
            </p>
          </>
        )}

        <div className="mt-6 space-y-2">
          {(phase === 'ready' || phase === 'claiming') &&
            (!hasVault ? (
              <button onClick={() => openModal('onboarding')} className="tap cru-btn-primary w-full h-[54px] text-[16px] font-bold">
                {L('Create wallet')}
              </button>
            ) : !isUnlocked ? (
              <button onClick={() => openModal('onboarding')} className="tap cru-btn-primary w-full h-[54px] text-[16px] font-bold">
                {L('Unlock')}
              </button>
            ) : (
              <button onClick={claim} disabled={phase === 'claiming'} className="tap cru-btn-primary w-full h-[54px] text-[16px] font-bold disabled:opacity-60">
                {phase === 'claiming' ? L('Sending...') : L('Claim {n} TON', { n: shown })}
              </button>
            ))}
          <button
            onClick={() => close(phase === 'done')}
            className="tap w-full h-11 text-[14px] font-semibold"
            style={{ color: 'var(--tx2)' }}
          >
            {phase === 'ready' ? L('Later') : L('Close')}
          </button>
        </div>
      </div>
    </div>
  );
};
