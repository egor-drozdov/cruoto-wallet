import { useCallback } from 'react';
import type { ChainId, DerivedAccount, TokenAsset, TxRecord } from '../types/wallet';
import { broadcastTransfer, broadcastTonSwap, planSend } from '../services/txEngine';
import { BRAND_CONFIG } from '../config/brand';
import type { BetaFlags } from '../config/brand';
import { NETWORKS } from '../services/chains/networks';
import { usePersistedState } from './usePersistedState';
import { L } from '../i18n';
import {
  buildCheckLink,
  checkSeedFromMnemonic,
  checkWallet,
  markCheckSeen,
  nextCheckNumber,
  saveCheck,
  sweepCheck,
  CHECK_FEE_RESERVE_TON,
  CHECK_MAX_TON,
  CHECK_MIN_TON,
  type StoredCheck,
} from '../services/chains/tonCheck';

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

  /** Funds a new one-time check wallet from the active account and returns its link. */
  const createTonCheck = useCallback(
    async (tonToken: TokenAsset, amountTon: number): Promise<{ link: string; check: StoredCheck; tx: TxRecord }> => {
      if (!sessionMnemonic || !activeAccount) throw new Error(L('Unlock your wallet first'));
      if (!(amountTon >= CHECK_MIN_TON && amountTon <= CHECK_MAX_TON)) throw new Error(L('Amount out of range'));
      const total = amountTon + CHECK_FEE_RESERVE_TON;
      if (tonToken.balance < total + 0.02) throw new Error(L('Not enough TON for the check and network fees'));
      const n = nextCheckNumber();
      const seed = checkSeedFromMnemonic(sessionMnemonic, n);
      const { address } = checkWallet(seed);
      const res = await broadcastTransfer({
        mnemonic: sessionMnemonic,
        accountIndex: activeAccount.index,
        token: tonToken,
        to: address,
        amount: total,
      });
      const check: StoredCheck = { n, owner: activeAccount.tonAddress, address, amountTon, createdAt: Date.now() };
      saveCheck(check);
      const tx = recordTx({
        hash: res.hash,
        type: 'gift',
        chain: 'TON',
        status: res.status,
        from: activeAccount.tonAddress,
        to: address,
        symbol: 'TON',
        amount: Number(total.toFixed(6)),
        usdValue: total * tonToken.priceUsd,
        networkFeeNative: res.networkFeeNative,
        networkFeeSymbol: 'TON',
        networkFeeUsd: 0.03,
        memo: L('Crypto check'),
      });
      return { link: buildCheckLink(seed), check, tx };
    },
    [sessionMnemonic, activeAccount, recordTx]
  );

  /** Link of one of my checks again (needs the unlocked phrase). */
  const checkLinkOf = useCallback(
    (n: number): string | null => (sessionMnemonic ? buildCheckLink(checkSeedFromMnemonic(sessionMnemonic, n)) : null),
    [sessionMnemonic]
  );

  /** Moves the whole check to the active account: claiming someone's check, or taking my own back. */
  const sweepTonCheck = useCallback(
    async (seedOrN: Uint8Array | number, amountTon: number, priceUsd: number): Promise<TxRecord> => {
      if (!activeAccount) throw new Error(L('Unlock your wallet first'));
      let seed: Uint8Array;
      if (typeof seedOrN === 'number') {
        if (!sessionMnemonic) throw new Error(L('Unlock your wallet first'));
        seed = checkSeedFromMnemonic(sessionMnemonic, seedOrN);
      } else seed = seedOrN;
      const { address } = checkWallet(seed);
      await sweepCheck(seed, activeAccount.tonAddress);
      markCheckSeen(address);
      return recordTx({
        hash: `ton_check_${address.slice(-8)}_${Date.now().toString(16)}`,
        type: 'receive',
        chain: 'TON',
        status: 'pending',
        from: address,
        to: activeAccount.tonAddress,
        symbol: 'TON',
        amount: Number(amountTon.toFixed(6)),
        usdValue: amountTon * priceUsd,
        networkFeeNative: 0.005,
        networkFeeSymbol: 'TON',
        networkFeeUsd: 0.01,
        memo: L('Crypto check'),
      });
    },
    [sessionMnemonic, activeAccount, recordTx]
  );

  const resetTransactions = useCallback(() => setTxs([]), [setTxs]);

  return {
    txs,
    recordTx,
    updateTxStatus,
    patchTx,
    executeTransfer,
    executeTonSwap,
    createTonCheck,
    checkLinkOf,
    sweepTonCheck,
    resetTransactions,
  };
}
