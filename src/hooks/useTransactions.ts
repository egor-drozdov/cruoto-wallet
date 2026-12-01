import { useCallback } from 'react';
import type { ChainId, DerivedAccount, TokenAsset, TxRecord } from '../types/wallet';
import { broadcastTransfer, broadcastTonSwap, planSend } from '../services/txEngine';
import { BRAND_CONFIG } from '../config/brand';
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
    (tx: Omit<TxRecord, 'id' | 'timestamp'>): TxRecord => {
      const full: TxRecord = { ...tx, id: `tx-${Date.now()}`, timestamp: Date.now() };
      setTxs((prev) => [full, ...prev]);
      if (tx.type === 'swap' && tx.status !== 'simulated') {
        const saved = swapFeePct < 0.5 ? tx.usdValue * ((0.5 - swapFeePct) / 100) : 0;
        onRealSwapRecorded(tx.usdValue, saved);
      }
      return full;
    },
    [setTxs, swapFeePct, onRealSwapRecorded]
  );

  const patchTx = useCallback(
    (id: string, patch: Partial<TxRecord>) => {
      setTxs((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    },
    [setTxs]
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
        const record = recordTx({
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
        return { mode: 'on-chain' as const, hash: res.hash, tx: record };
      }

      const simId = `SIM-${Date.now().toString(36).toUpperCase()}`;
      const simRecord = recordTx({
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
      return { mode: 'simulated' as const, hash: simId, tx: simRecord };
    },
    [sessionMnemonic, activeAccount, beta, recordTx, showToast]
  );

  const executeTonSwap = useCallback(
    async (req: { from: TokenAsset; to: TokenAsset; amount: number }) => {
      if (!sessionMnemonic || !activeAccount) throw new Error(L('Unlock your wallet first'));
      const referral =
        BRAND_CONFIG.FEE_RECIPIENT_TON && swapFeePct > 0
          ? { address: BRAND_CONFIG.FEE_RECIPIENT_TON, bps: Math.round(swapFeePct * 100) }
          : null;
      const res = await broadcastTonSwap({
        mnemonic: sessionMnemonic,
        accountIndex: activeAccount.index,
        from: req.from,
        to: req.to,
        amount: req.amount,
        referral,
      });
      const swapRecord = recordTx({
        hash: res.hash,
        type: 'swap',
        chain: 'TON',
        status: 'pending',
        from: activeAccount.tonAddress,
        to: 'STON.fi',
        symbol: `${req.from.symbol}→${req.to.symbol}`,
        amount: Number(req.amount.toFixed(6)),
        usdValue: req.amount * req.from.priceUsd,
        networkFeeNative: 0.3,
        networkFeeSymbol: 'TON',
        networkFeeUsd: 0.3 * 1,
        dexRoute: `STON.fi (min received ${res.minOut.toFixed(4)} ${req.to.symbol})`,
        interfaceFeeUsd: referral ? req.amount * req.from.priceUsd * (swapFeePct / 100) : 0,
      });
      return { ...res, tx: swapRecord };
    },
    [sessionMnemonic, activeAccount, swapFeePct, recordTx]
  );

  const resetTransactions = useCallback(() => setTxs([]), [setTxs]);

  return {
    txs,
    recordTx,
    updateTxStatus,
    patchTx,
    executeTransfer,
    executeTonSwap,
    resetTransactions,
  };
}
