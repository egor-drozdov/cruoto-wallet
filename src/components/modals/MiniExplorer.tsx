import React, { useEffect, useRef, useState } from 'react';
import { X, ExternalLink, Check, Loader2, XCircle, Copy, FlaskConical, PenLine, Send, ShieldCheck } from 'lucide-react';
import { useWallet } from '../../context/WalletContext';
import { NETWORKS, networkLabel } from '../../services/chains/networks';
import { checkTxStatus, isPlaceholderHash } from '../../services/chains/status';
import { CoinIcon } from '../CoinIcon';
import { t as tr, L } from '../../i18n';
import type { ChainId, TxRecord } from '../../types/wallet';
import { copyWithToast } from '../../utils/clipboard';

const POLL_MS = 4_000;
const SLOW_AFTER_MS = 10 * 60 * 1000;

function short(s: string, head = 8, tail = 6): string {
  return s.length > head + tail + 1 ? `${s.slice(0, head)}…${s.slice(-tail)}` : s;
}

function explorerUrl(tx: TxRecord): string | null {
  if (tx.chain === 'OTHER') return null;
  const net = NETWORKS[tx.chain as ChainId];
  if (!isPlaceholderHash(tx.hash)) return net.txUrl(tx.hash);
  return tx.from ? net.addressUrl(tx.from) : null;
}

/**
 * Transfer status window. Opens right after a send or swap and also from Recent Activity.
 * It asks the network every few seconds and moves through: signed, sent, confirmed (or failed).
 */
export const MiniExplorer: React.FC = () => {
  const { closeModal, selectedTx, txs, patchTx, showToast } = useWallet();
  const tx = selectedTx ? txs.find((t) => t.id === selectedTx.id) ?? selectedTx : null;
  const [now, setNow] = useState(Date.now());
  const busy = useRef(false);

  // Poll the network while the transfer is pending.
  useEffect(() => {
    if (!tx || tx.status !== 'pending') return;
    let stopped = false;
    const tick = async () => {
      setNow(Date.now());
      if (busy.current) return;
      busy.current = true;
      try {
        const res = await checkTxStatus(tx);
        if (stopped) return;
        if (res.status !== 'pending' || (res.hash && res.hash !== tx.hash)) {
          patchTx(tx.id, {
            status: res.status === 'pending' ? tx.status : res.status,
            ...(res.hash ? { hash: res.hash } : {}),
            ...(res.feeNative !== undefined ? { networkFeeNative: Number(res.feeNative.toPrecision(4)) } : {}),
          });
        }
      } finally {
        busy.current = false;
      }
    };
    tick();
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart polling only when this transfer's identity or status changes
  }, [tx?.id, tx?.status, tx?.hash, patchTx]);

  if (!tx) return null;

  const simulated = tx.status === 'simulated';
  const confirmed = tx.status === 'confirmed';
  const failed = tx.status === 'failed';
  const pending = tx.status === 'pending';
  const elapsed = Math.max(0, Math.round((now - tx.timestamp) / 1000));
  const slow = pending && now - tx.timestamp > SLOW_AFTER_MS;
  const url = explorerUrl(tx);
  const coin = tx.symbol.split('→')[0];

  const steps: { icon: React.FC<{ className?: string }>; label: string; state: 'done' | 'active' | 'todo' | 'bad' }[] = [
    { icon: PenLine, label: tr('txs.step.signed'), state: 'done' },
    { icon: Send, label: tr('txs.step.sent'), state: 'done' },
    {
      icon: ShieldCheck,
      label: failed ? tr('txs.failed') : tr('txs.step.confirmed'),
      state: confirmed ? 'done' : failed ? 'bad' : 'active',
    },
  ];

  const headline = simulated
    ? tr('txs.simulated')
    : confirmed
    ? tr('txs.confirmed')
    : failed
    ? tr('txs.failed')
    : tr('txs.pending');
  const headColor = simulated ? 'var(--warn)' : confirmed ? 'var(--ok)' : failed ? 'var(--bad)' : 'var(--tx)';

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold">{tr('txs.title')}</h2>
        <button onClick={closeModal} aria-label={tr('common.close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Big status */}
      <div className="flex flex-col items-center text-center pt-1 pb-2 anim-pop">
        <div className="relative w-20 h-20 flex items-center justify-center">
          {pending && <span className="orb-ring absolute inset-0 rounded-full" style={{ backgroundColor: 'var(--t2)' }} />}
          <div
            className="relative w-16 h-16 rounded-full flex items-center justify-center"
            style={{
              backgroundColor: simulated
                ? 'color-mix(in srgb, var(--warn) 18%, transparent)'
                : confirmed
                ? 'var(--t1)'
                : failed
                ? 'color-mix(in srgb, var(--bad) 16%, transparent)'
                : 'var(--t2)',
              color: headColor,
            }}
          >
            {simulated ? (
              <FlaskConical className="w-8 h-8" />
            ) : confirmed ? (
              <Check className="w-9 h-9 stroke-[2.5]" />
            ) : failed ? (
              <XCircle className="w-9 h-9" />
            ) : (
              <Loader2 className="w-8 h-8 animate-spin" />
            )}
          </div>
        </div>
        <div className="mt-3 text-[18px] font-bold" style={{ color: headColor }}>{headline}</div>
        <div className="mt-1 flex items-center gap-2 text-[26px] font-bold tabular-nums">
          <CoinIcon symbol={coin} size={28} />
          {tx.amount} {tx.symbol}
        </div>
        {pending && (
          <div className="text-[12px] mt-1 tabular-nums" style={{ color: 'var(--tx2)' }}>
            {tr('txs.elapsed', { s: elapsed })}
          </div>
        )}
      </div>

      {/* Steps */}
      {!simulated && (
        <div className="cru-card p-4 space-y-3">
          {steps.map((st, i) => (
            <div key={i} className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor:
                    st.state === 'done' ? 'var(--ac)' : st.state === 'bad' ? 'var(--bad)' : 'var(--elev)',
                  color: st.state === 'done' ? 'var(--acfg)' : st.state === 'bad' ? '#fff' : 'var(--tx2)',
                }}
              >
                {st.state === 'done' ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : st.state === 'active' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : st.state === 'bad' ? (
                  <X className="w-4 h-4" />
                ) : (
                  <st.icon className="w-4 h-4" />
                )}
              </div>
              <span className="text-[14px] font-semibold" style={{ color: st.state === 'active' ? 'var(--tx)' : undefined }}>
                {st.label}
              </span>
            </div>
          ))}
        </div>
      )}

      {simulated && (
        <div
          className="p-3.5 rounded-[14px] text-[13px] leading-[19px]"
          style={{ backgroundColor: 'color-mix(in srgb, var(--warn) 13%, var(--surf))', color: 'var(--warn)' }}
        >
          {tr('txs.simulatedBody')}
        </div>
      )}

      {slow && (
        <div className="p-3 rounded-[12px] text-[12px] leading-[17px]" style={{ backgroundColor: 'var(--surf)', color: 'var(--tx2)' }}>
          {tr('txs.slow')}
        </div>
      )}

      {failed && (
        <div
          className="p-3 rounded-[12px] text-[12px] leading-[17px]"
          style={{ backgroundColor: 'color-mix(in srgb, var(--bad) 12%, var(--surf))', color: 'var(--bad)' }}
        >
          {tr('txs.failedBody')}
        </div>
      )}

      {/* Details */}
      <div className="cru-card p-4 space-y-2.5 text-[13px]">
        <div className="flex justify-between gap-3">
          <span style={{ color: 'var(--tx2)' }}>{tr('txs.network')}</span>
          <span className="font-semibold">{networkLabel(tx.chain)}</span>
        </div>
        {tx.to && (
          <div className="flex justify-between gap-3">
            <span style={{ color: 'var(--tx2)' }}>{tr('txs.to')}</span>
            <span className="tabular-nums text-[12px]">{short(tx.to)}</span>
          </div>
        )}
        {tx.from && (
          <div className="flex justify-between gap-3">
            <span style={{ color: 'var(--tx2)' }}>{tr('txs.from')}</span>
            <span className="tabular-nums text-[12px]">{short(tx.from)}</span>
          </div>
        )}
        <div className="flex justify-between gap-3">
          <span style={{ color: 'var(--tx2)' }}>{tr('txs.fee')}</span>
          <span className="font-semibold tabular-nums">
            ≈ {tx.networkFeeNative} {tx.networkFeeSymbol}
          </span>
        </div>
        {tx.dexRoute && (
          <div className="flex justify-between gap-3">
            <span style={{ color: 'var(--tx2)' }}>{tr('txs.route')}</span>
            <span className="font-semibold text-right">{tx.dexRoute}</span>
          </div>
        )}
        <div className="flex justify-between gap-3 items-center">
          <span style={{ color: 'var(--tx2)' }}>{tr('txs.hash')}</span>
          <button
            onClick={() => {
              copyWithToast(tx.hash, tr('txs.copied'), L('Could not copy'), showToast);
            }}
            className="tap inline-flex items-center gap-1 tabular-nums text-[12px]"
          >
            {isPlaceholderHash(tx.hash) && !simulated ? tr('txs.hashPending') : short(tx.hash)}
            <Copy className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="flex justify-between gap-3">
          <span style={{ color: 'var(--tx2)' }}>{tr('txs.time')}</span>
          <span className="tabular-nums">{new Date(tx.timestamp).toLocaleString()}</span>
        </div>
      </div>

      {tx.type === 'swap' && !simulated && (
        <div className="text-[12px] leading-[17px] px-1" style={{ color: 'var(--tx2)' }}>
          {tr('txs.swapNote')}
        </div>
      )}

      <div className={`grid gap-2 ${url && !simulated ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button onClick={closeModal} className="tap h-12 cru-btn-secondary text-[14px] font-semibold">
          {pending ? tr('txs.closeKeep') : tr('common.done')}
        </button>
        {url && !simulated ? (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="tap h-12 cru-btn-primary text-[14px] inline-flex items-center justify-center gap-1.5"
          >
            {tr('txs.openExplorer')} <ExternalLink className="w-4 h-4" />
          </a>
        ) : null}
      </div>
    </>
  );
};
