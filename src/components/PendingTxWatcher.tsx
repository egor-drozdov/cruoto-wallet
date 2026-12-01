import { useEffect, useRef } from 'react';
import { useWallet } from '../context/WalletContext';
import { checkTxStatus } from '../services/chains/status';
import { t as tr } from '../i18n';

const INTERVAL_MS = 12_000;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Keeps checking pending transfers in the background (also when the status window is closed)
 * and shows a short message when one is confirmed or fails. Renders nothing.
 */
export const PendingTxWatcher: React.FC = () => {
  const { txs, patchTx, showToast } = useWallet();
  const txsRef = useRef(txs);
  txsRef.current = txs;
  const running = useRef(false);

  useEffect(() => {
    const tick = async () => {
      if (running.current) return;
      running.current = true;
      try {
        const now = Date.now();
        const pending = txsRef.current.filter((t) => t.status === 'pending' && now - t.timestamp < MAX_AGE_MS).slice(0, 5);
        for (const tx of pending) {
          const res = await checkTxStatus(tx);
          if (res.status === 'pending') {
            if (res.hash && res.hash !== tx.hash) patchTx(tx.id, { hash: res.hash });
            continue;
          }
          patchTx(tx.id, {
            status: res.status,
            ...(res.hash ? { hash: res.hash } : {}),
            ...(res.feeNative !== undefined ? { networkFeeNative: Number(res.feeNative.toPrecision(4)) } : {}),
          });
          showToast(
            res.status === 'confirmed'
              ? tr('txs.toastConfirmed', { amount: tx.amount, symbol: tx.symbol })
              : tr('txs.toastFailed', { amount: tx.amount, symbol: tx.symbol })
          );
        }
      } finally {
        running.current = false;
      }
    };
    const id = window.setInterval(tick, INTERVAL_MS);
    tick();
    return () => window.clearInterval(id);
  }, [patchTx, showToast]);

  return null;
};
