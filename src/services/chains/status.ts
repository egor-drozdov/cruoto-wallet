import { BRAND_CONFIG } from '../../config/brand';
import type { TxRecord } from '../../types/wallet';
import { callEvmRpcWithFailover } from '../rpc/evm';
import { fetchWithTimeout } from '../rpc/shared';

export type TxState = 'pending' | 'confirmed' | 'failed';

export interface TxCheck {
  status: TxState;
  /** Real network hash when it becomes known (TON transfers start with a local placeholder). */
  hash?: string;
  /** Actual fee paid, in the network coin, when the network reports it. */
  feeNative?: number;
}

const NOT_FOUND: TxCheck = { status: 'pending' };

/** A hash that was produced by this app before the network assigned the real one. */
export function isPlaceholderHash(hash: string): boolean {
  return hash.startsWith('ton_') || hash.startsWith('SIM-') || hash.startsWith('tx-');
}

function tonSeqnoFromHash(hash: string): number | null {
  const m = /^ton_(?:seqno|jetton|swap)_(\d+)_/.exec(hash);
  return m ? Number(m[1]) : null;
}

async function checkTon(tx: TxRecord): Promise<TxCheck> {
  const sentSeqno = tonSeqnoFromHash(tx.hash);
  if (sentSeqno === null || !tx.from) return NOT_FOUND;
  const base = BRAND_CONFIG.RPC_POOLS.TON[0];
  const seqRes = await fetchWithTimeout(`${base}/wallet/${encodeURIComponent(tx.from)}/seqno`, { method: 'GET' }, 10_000);
  if (!seqRes.ok) return NOT_FOUND;
  const { seqno } = (await seqRes.json()) as { seqno?: number };
  // The wallet counter moves up by one when the network accepts the transfer.
  if (typeof seqno !== 'number' || seqno <= sentSeqno) return NOT_FOUND;

  const txRes = await fetchWithTimeout(
    `${base}/blockchain/accounts/${encodeURIComponent(tx.from)}/transactions?limit=5`,
    { method: 'GET' },
    10_000
  );
  if (!txRes.ok) return { status: 'confirmed' };
  const data = (await txRes.json()) as { transactions?: { hash: string; success?: boolean; aborted?: boolean; utime?: number }[] };
  const sentAt = Math.floor(tx.timestamp / 1000) - 120;
  const mine = (data.transactions ?? []).find((t) => (t.utime ?? 0) >= sentAt);
  if (!mine) return { status: 'confirmed' };
  const failed = mine.aborted === true || mine.success === false;
  return { status: failed ? 'failed' : 'confirmed', hash: mine.hash };
}

async function checkEvm(tx: TxRecord): Promise<TxCheck> {
  const chain = tx.chain;
  if (chain !== 'ETHEREUM' && chain !== 'BASE' && chain !== 'ARBITRUM' && chain !== 'BNB' && chain !== 'POLYGON') return NOT_FOUND;
  const receipt = (await callEvmRpcWithFailover(chain, 'eth_getTransactionReceipt', [tx.hash])) as {
    status?: string;
    gasUsed?: string;
    effectiveGasPrice?: string;
  } | null;
  if (!receipt) return NOT_FOUND;
  let feeNative: number | undefined;
  if (receipt.gasUsed && receipt.effectiveGasPrice) {
    feeNative = Number(BigInt(receipt.gasUsed) * BigInt(receipt.effectiveGasPrice)) / 1e18;
  }
  return { status: receipt.status === '0x0' ? 'failed' : 'confirmed', feeNative };
}

async function checkBitcoin(tx: TxRecord): Promise<TxCheck> {
  for (const base of BRAND_CONFIG.RPC_POOLS.BITCOIN) {
    try {
      const res = await fetchWithTimeout(`${base}/tx/${tx.hash}/status`, { method: 'GET' }, 10_000);
      if (!res.ok) continue;
      const s = (await res.json()) as { confirmed?: boolean };
      return { status: s.confirmed ? 'confirmed' : 'pending' };
    } catch {
      // try the next explorer
    }
  }
  return NOT_FOUND;
}

async function checkTron(tx: TxRecord): Promise<TxCheck> {
  const res = await fetchWithTimeout(
    `${BRAND_CONFIG.RPC_POOLS.TRON[0]}/wallet/gettransactioninfobyid`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value: tx.hash }) },
    10_000
  );
  if (!res.ok) return NOT_FOUND;
  const info = (await res.json()) as { blockNumber?: number; receipt?: { result?: string } };
  if (!info.blockNumber) return NOT_FOUND;
  const result = info.receipt?.result;
  const bad = result !== undefined && result !== 'SUCCESS';
  return { status: bad ? 'failed' : 'confirmed' };
}

/**
 * Asks the network what happened to a transfer. Never throws: a network error just means "still pending",
 * so a flaky connection can never mark a transfer as failed by mistake.
 */
export async function checkTxStatus(tx: TxRecord): Promise<TxCheck> {
  try {
    switch (tx.chain) {
      case 'TON':
        return await checkTon(tx);
      case 'BITCOIN':
        return await checkBitcoin(tx);
      case 'TRON':
        return await checkTron(tx);
      case 'OTHER':
        return NOT_FOUND;
      default:
        return await checkEvm(tx);
    }
  } catch {
    return NOT_FOUND;
  }
}
