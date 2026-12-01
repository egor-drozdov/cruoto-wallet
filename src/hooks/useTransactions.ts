import { useCallback } from 'react';
import type { ChainId, DerivedAccount, TokenAsset, TxRecord } from '../types/wallet';
import { broadcastTransfer, planSend } from '../services/txEngine';
import type { BetaFlags } from '../config/brand';
import { NETWORKS } from '../services/chains/networks';
import { usePersistedState } from './usePersistedState';
import { L } from '../i18n';

export function useTransactions(params: {
  sessionMnemonic: string | null;
  activeAccount: DerivedAccount | null;
  swapFeePct: number;
  beta: BetaFlags;
  onRealSwapRecorded: (usdValue: number, savedUsd: number) => void;
  showToast: (msg: string) => void;
  onQuotaError: () => void;
}) {
  const { sessionMnemonic, activeAccount, swapFeePct, beta, onRealSwapRecorded, showToast, onQuotaError } = params;

  const [txs, setTxs] = usePersistedState<TxRecord[]>('cruoto_txs_v1', [], onQuotaError);

  const recordTx = useCallback(
    (tx: Omit<TxRecord, 'id' | 'timestamp'>) => {
      const full: TxRecord = { ...tx, id: `tx-${Date.now()}`, timestamp: Date.now() };
      setTxs((prev) => [full, ...prev]);
      if (tx.type === 'swap' && tx.status !== 'simulated') {
        const saved = swapFeePct < 0.5 ? tx.usdValue * ((0.5 - swapFeePct) / 100) : 0;
        onRealSwapRecorded(tx.usdValue, saved);
      }
    },
    [setTxs, swapFeePct, onRealSwapRecorded]
  );

  const updateTxStatus = useCallback(
    (id: string, status: TxRecord['status']) => {
      setTxs((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    },
    [setTxs]
  );

  const executeTransfer = useCallback(
    async (req: { token: TokenAsset; to: string; amountToken: number; memo?: string }) => {
      const { token, to, amountToken, memo } = req;
      const plan = planSend(token, beta);
      const hasFunds = token.balance >= amountToken && amountToken > 0;
      const fromAddress =
        token.chain === 'OTHER' ? '' : (activeAccount ? NETWORKS[token.chain].addressOf(activeAccount) : '') ?? '';

      if (sessionMnemonic && activeAccount && plan.mode === 'live' && hasFunds) {
        const res = await broadcastTransfer({
          mnemonic: sessionMnemonic,
          accountIndex: activeAccount.index,
          token,
          to,
          amount: amountToken,
          memo,
        });
        recordTx({
          hash: res.hash,
          type: 'send',
          chain: token.chain,
          status: res.status,
          from: fromAddress,
          to,
          symbol: token.symbol,
          amount: Number(amountToken.toFixed(6)),
          usdValue: amountToken * token.priceUsd,
          networkFeeNative: res.networkFeeNative,
          networkFeeSymbol: res.networkFeeSymbol,
          networkFeeUsd: token.chain === 'TON' ? 0.03 : token.chain === 'BITCOIN' ? 1.5 : 0.4,
          memo: memo || undefined,
        });
        showToast(res.note);
        return { mode: 'on-chain' as const, hash: res.hash };
      }

      const simId = `SIM-${Date.now().toString(36).toUpperCase()}`;
      recordTx({
        hash: simId,
        type: 'send',
        chain: token.chain,
        status: 'simulated',
        from: fromAddress,
        to,
        symbol: token.symbol,
        amount: Number(amountToken.toFixed(6)),
        usdValue: amountToken * token.priceUsd,
        networkFeeNative: 0,
        networkFeeSymbol: token.chain === 'OTHER' ? '' : NETWORKS[token.chain].nativeSymbol,
        networkFeeUsd: 0,
        memo: memo || undefined,
      });
      showToast(L('Local simulation recorded ({id}): no on-chain funds were moved.', { id: simId }));
      return { mode: 'simulated' as const, hash: simId };
    },
    [sessionMnemonic, activeAccount, beta, recordTx, showToast]
  );

  const resetTransactions = useCallback(() => setTxs([]), [setTxs]);

  return {
    txs,
    recordTx,
    updateTxStatus,
    executeTransfer,
    resetTransactions,
  };
}
