import React, { useEffect, useMemo, useState } from 'react';
import { X, Gift, Send, Copy, Undo2, ShieldAlert, Check, Lock } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { L } from '../../i18n';
import { buildShareUrl } from '../../services/referral';
import {
  checkBalanceTon,
  loadChecks,
  CHECK_EMPTY_TON,
  CHECK_FEE_RESERVE_TON,
  CHECK_MAX_TON,
  CHECK_MIN_TON,
  type StoredCheck,
} from '../../services/chains/tonCheck';
import { copyWithToast } from '../../utils/clipboard';

function openTelegramShare(url: string) {
  const tg = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp;
  if (tg?.openTelegramLink) tg.openTelegramLink(url);
  else window.open(url, '_blank', 'noopener');
}

type CheckState = 'loading' | 'waiting' | 'claimed' | 'unknown';

/**
 * Crypto check: TON put into a one-time wallet whose key travels in the link.
 * Creating one sends real TON, so it sits behind the Beta switch until it has been tested with real funds.
 */
export const GiftEnvelope: React.FC = () => {
  const { closeModal, openModal, tokens, activeAccount, isUnlocked, beta, showToast, networkUnavailable, createTonCheck, checkLinkOf, sweepTonCheck } =
    useWallet();
  const ton = tokens.find((t) => t.id === 'ton-native');
  const [amount, setAmount] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ link: string; amount: number } | null>(null);
  const [checks, setChecks] = useState<StoredCheck[]>(() => loadChecks());
  const [states, setStates] = useState<Record<string, CheckState>>({});
  const [workingOn, setWorkingOn] = useState<number | null>(null);

  const mine = useMemo(() => checks.filter((c) => c.owner === activeAccount?.tonAddress), [checks, activeAccount]);
  const value = Number(amount.replace(',', '.')) || 0;
  const balance = ton?.balance ?? 0;
  const inRange = value >= CHECK_MIN_TON && value <= CHECK_MAX_TON;
  const enough = balance >= value + CHECK_FEE_RESERVE_TON + 0.02;
  const canCreate = beta.TON_CHECKS && isUnlocked && !networkUnavailable && inRange && enough && understood && !busy && Boolean(ton);

  useEffect(() => {
    let alive = true;
    for (const c of mine) {
      setStates((s) => ({ ...s, [c.address]: s[c.address] ?? 'loading' }));
      checkBalanceTon(c.address).then(
        (b) => alive && setStates((s) => ({ ...s, [c.address]: b > CHECK_EMPTY_TON ? 'waiting' : 'claimed' })),
        () => alive && setStates((s) => ({ ...s, [c.address]: 'unknown' })),
      );
    }
    return () => {
      alive = false;
    };
  }, [mine]);

  const shareText = (n: number) => L('A crypto check for {n} TON in Cruoto. Open the link to claim it.', { n });
  const share = (link: string, n: number) => openTelegramShare(buildShareUrl(link, shareText(n)));
  const copy = (link: string) =>
    copyWithToast(link, L('Link copied'), L('Could not copy'), showToast);

  const create = async () => {
    if (!ton || !canCreate) return;
    setBusy(true);
    try {
      const r = await createTonCheck(ton, value);
      setCreated({ link: r.link, amount: value });
      setChecks(loadChecks());
      setAmount('');
      setUnderstood(false);
    } catch (e) {
      showToast(e instanceof Error ? e.message : L('Could not create the check'));
    } finally {
      setBusy(false);
    }
  };

  const takeBack = async (c: StoredCheck) => {
    setWorkingOn(c.n);
    try {
      await sweepTonCheck(c.n, c.amountTon, ton?.priceUsd ?? 0);
      setStates((s) => ({ ...s, [c.address]: 'claimed' }));
      showToast(L('The check is coming back to your wallet'));
    } catch (e) {
      showToast(e instanceof Error ? e.message : L('Could not take the check back'));
    } finally {
      setWorkingOn(null);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{L('Crypto check')}</h2>
        <button onClick={closeModal} aria-label={L('Close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="cru-card p-4 flex items-start gap-3">
        <div className="w-11 h-11 shrink-0 rounded-[14px] flex items-center justify-center" style={{ backgroundColor: 'var(--t3)', color: 'var(--ac2)' }}>
          <Gift className="w-6 h-6" />
        </div>
        <p className="text-[13px] leading-[19px]">
          {L('Send TON as a link to anyone in Telegram, even without a wallet. The money waits in a separate one-time wallet; the key is only in the link. An unclaimed check can be taken back.')}
        </p>
      </div>

      {created ? (
        <div className="cru-card p-4 space-y-3">
          <div className="flex items-center gap-2 text-[15px] font-bold">
            <Check className="w-5 h-5" style={{ color: 'var(--ok)' }} /> {L('Check for {n} TON is ready', { n: created.amount })}
          </div>
          <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
            {L('The network confirms the transfer in a few seconds. Send the link only to the person it is for.')}
          </p>
          <div className="flex gap-2">
            <button onClick={() => share(created.link, created.amount)} className="tap flex-1 h-12 rounded-[14px] text-[14px] font-bold inline-flex items-center justify-center gap-2" style={{ backgroundColor: 'var(--ac)', color: 'var(--acfg)' }}>
              <Send className="w-4 h-4" /> {L('Share in Telegram')}
            </button>
            <button onClick={() => copy(created.link)} aria-label={L('Copy link')} className="tap w-12 h-12 rounded-[14px] flex items-center justify-center" style={{ backgroundColor: 'var(--elev)' }}>
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <button onClick={() => setCreated(null)} className="tap w-full h-10 text-[13px] font-semibold" style={{ color: 'var(--tx2)' }}>
            {L('Create another check')}
          </button>
        </div>
      ) : !beta.TON_CHECKS ? (
        <div className="cru-card p-4 space-y-3">
          <p className="text-[13px] leading-[19px]">
            {L('Creating checks is a Beta feature: it sends real TON. Turn it on in Settings, Beta section.')}
          </p>
          <button onClick={() => openModal('settings')} className="tap w-full h-11 cru-btn-secondary text-[14px] font-semibold">
            {L('Open Settings')}
          </button>
        </div>
      ) : !isUnlocked ? (
        <div className="cru-card p-4 flex items-center gap-3 text-[13px]">
          <Lock className="w-5 h-5 shrink-0" /> {L('Unlock your wallet first')}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="cru-card p-4 space-y-3">
            <label className="text-[12px] font-semibold" style={{ color: 'var(--tx2)' }}>
              {L('Amount, TON')}
            </label>
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
              placeholder="1"
              className="w-full cru-input px-4 h-12 text-[18px] font-bold"
            />
            <div className="flex gap-2">
              {[1, 5, 10].map((n) => (
                <button key={n} onClick={() => setAmount(String(n))} className="tap h-8 px-3 rounded-full text-[13px] font-semibold" style={{ backgroundColor: 'var(--elev)' }}>
                  {n} TON
                </button>
              ))}
            </div>
            <p className="text-[12px] leading-[17px]" style={{ color: 'var(--tx2)' }}>
              {L('Balance: {b} TON. Plus {f} TON for network fees; what is left goes to your friend. From {min} to {max} TON.', {
                b: balance.toFixed(2),
                f: CHECK_FEE_RESERVE_TON,
                min: CHECK_MIN_TON,
                max: CHECK_MAX_TON,
              })}
            </p>
            {value > 0 && inRange && !enough && (
              <p className="text-[12px] font-semibold" style={{ color: 'var(--bad)' }}>
                {L('Not enough TON for the check and network fees')}
              </p>
            )}
          </div>

          <button
            onClick={() => setUnderstood((v) => !v)}
            className="tap w-full cru-card p-3.5 flex items-start gap-3 text-left"
            role="checkbox"
            aria-checked={understood}
          >
            <span
              className="w-5 h-5 mt-0.5 shrink-0 rounded-md flex items-center justify-center"
              style={understood ? { backgroundColor: 'var(--ac)', color: 'var(--acfg)' } : { border: '2px solid var(--bd2)' }}
            >
              {understood && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </span>
            <span className="text-[12px] leading-[17px]">
              <ShieldAlert className="inline w-3.5 h-3.5 mr-1 -mt-0.5" style={{ color: 'var(--warn, var(--bad))' }} />
              {L('Anyone who has the link can take the money. I will send it only in a private chat.')}
            </span>
          </button>

          <button onClick={create} disabled={!canCreate} className="tap w-full h-[54px] cru-btn-primary text-[16px] disabled:opacity-45">
            {busy ? L('Creating the check...') : value > 0 ? L('Create a check for {n} TON', { n: value }) : L('Create a check')}
          </button>
        </div>
      )}

      {mine.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-[14px] font-bold">{L('My checks')}</h3>
          {mine.map((c) => {
            const st = states[c.address] ?? 'loading';
            const link = checkLinkOf(c.n);
            return (
              <div key={c.n} className="cru-card p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-bold">{c.amountTon} TON</span>
                  <span className="text-[12px] font-semibold" style={{ color: st === 'waiting' ? 'var(--ac2)' : 'var(--tx2)' }}>
                    {st === 'loading'
                      ? L('Checking...')
                      : st === 'waiting'
                      ? L('Waiting to be claimed')
                      : st === 'claimed'
                      ? L('Claimed')
                      : L('Network unavailable')}
                  </span>
                </div>
                <div className="text-[11px]" style={{ color: 'var(--tx2)' }}>
                  {new Date(c.createdAt).toLocaleString()}
                </div>
                {st === 'waiting' && isUnlocked && link && (
                  <div className="flex gap-2">
                    <button onClick={() => share(link, c.amountTon)} className="tap flex-1 h-10 rounded-[12px] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5" style={{ backgroundColor: 'var(--elev)' }}>
                      <Send className="w-4 h-4" /> {L('Share')}
                    </button>
                    <button
                      onClick={() => takeBack(c)}
                      disabled={workingOn !== null}
                      className="tap flex-1 h-10 rounded-[12px] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-45"
                      style={{ backgroundColor: 'var(--elev)' }}
                    >
                      <Undo2 className="w-4 h-4" /> {workingOn === c.n ? L('Sending...') : L('Take back')}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};
