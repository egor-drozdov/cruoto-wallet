import { useCallback } from 'react';
import type { ChainId, DerivedAccount, TokenAsset, TxRecord } from '../types/wallet';
import { broadcastNativeTransfer } from '../services/txEngine';
import { usePersistedState } from './usePersistedState';

export function useTransactions(params: {
  sessionMnemonic: string | null;
  activeAccount: DerivedAccount | null;
  swapFeePct: number;
  onRealSwapRecorded: (usdValue: number, savedUsd: number) => void;
  showToast: (msg: string) => void;
  onQuotaError: () => void;
}) {
  const { sessionMnemonic, activeAccount, swapFeePct, onRealSwapRecorded, showToast, onQuotaError } = params;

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
      const isNative = token.id === 'ton-native' || token.id === 'eth-base';
      const hasFunds = token.balance >= amountToken && amountToken > 0;

      if (sessionMnemonic && activeAccount && isNative && hasFunds) {
        const res = await broadcastNativeTransfer({
          mnemonic: sessionMnemonic,
          accountIndex: activeAccount.index,
          chain: token.chain as ChainId,
          to,
          amountNative: amountToken,
          memo,
        });
        recordTx({
          hash: res.hash,
          type: 'send',
          chain: token.chain,
          status: res.status,
          from: token.chain === 'TON' ? activeAccount.tonAddress : activeAccount.evmAddress,
          to,
          symbol: token.symbol,
          amount: Number(amountToken.toFixed(6)),
          usdValue: amountToken * token.priceUsd,
          networkFeeNative: res.networkFeeNative,
          networkFeeSymbol: res.networkFeeSymbol,
          networkFeeUsd: token.chain === 'TON' ? 0.03 : 0.4,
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
        from: token.chain === 'TON' ? activeAccount?.tonAddress ?? '' : activeAccount?.evmAddress ?? '',
        to,
        symbol: token.symbol,
        amount: Number(amountToken.toFixed(6)),
        usdValue: amountToken * token.priceUsd,
        networkFeeNative: 0,
        networkFeeSymbol: token.chain === 'TON' ? 'TON' : 'ETH',
        networkFeeUsd: 0,
        memo: memo || undefined,
      });
      showToast(`Local simulation recorded (${simId}) — no on-chain funds were moved.`);
      return { mode: 'simulated' as const, hash: simId };
    },
    [sessionMnemonic, activeAccount, recordTx, showToast]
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
