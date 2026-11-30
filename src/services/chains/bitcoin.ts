import * as btc from '@scure/btc-signer';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { BRAND_CONFIG } from '../../config/brand';
import { fetchWithTimeout } from '../rpc/shared';

export interface Utxo {
  txid: string;
  vout: number;
  value: number; // satoshis
}

const DUST_SATS = 546;
/** vbytes for a native segwit (P2WPKH) transaction: overhead + inputs + outputs. */
export function estimateVbytes(inputs: number, outputs: number): number {
  return Math.ceil(10.5 + 68 * inputs + 31 * outputs);
}

export interface BuiltBitcoinTx {
  hex: string;
  txid: string;
  feeSats: number;
  changeSats: number;
}

/**
 * Builds and signs a native segwit transaction from known UTXOs. Pure: no network access.
 * Throws when the funds cannot cover amount plus fee.
 */
export function buildBitcoinTransaction(params: {
  privateKey: Uint8Array;
  utxos: Utxo[];
  to: string;
  amountSats: number;
  feeRateSatPerVb: number;
}): BuiltBitcoinTx {
  const { privateKey, utxos, to, amountSats, feeRateSatPerVb } = params;
  if (!Number.isInteger(amountSats) || amountSats < DUST_SATS) throw new Error('Amount is below the dust limit');
  const pub = secp256k1.getPublicKey(privateKey, true);
  const payment = btc.p2wpkh(pub, btc.NETWORK);

  const sorted = [...utxos].sort((a, b) => b.value - a.value);
  const picked: Utxo[] = [];
  let total = 0;
  let fee = 0;
  for (const u of sorted) {
    picked.push(u);
    total += u.value;
    fee = Math.ceil(estimateVbytes(picked.length, 2) * feeRateSatPerVb);
    if (total >= amountSats + fee) break;
  }
  if (total < amountSats + fee) throw new Error('Insufficient Bitcoin balance for amount plus network fee');

  let change = total - amountSats - fee;
  if (change < DUST_SATS) {
    // Too small to be worth a change output: it goes to miners instead.
    fee += change;
    change = 0;
  }

  const tx = new btc.Transaction();
  for (const u of picked) {
    tx.addInput({
      txid: u.txid,
      index: u.vout,
      witnessUtxo: { script: payment.script, amount: BigInt(u.value) },
    });
  }
  tx.addOutputAddress(to, BigInt(amountSats), btc.NETWORK);
  if (change > 0) tx.addOutputAddress(payment.address!, BigInt(change), btc.NETWORK);
  tx.sign(privateKey);
  tx.finalize();
  return { hex: tx.hex, txid: tx.id, feeSats: fee, changeSats: change };
}

async function getJson<T>(path: string): Promise<T> {
  let lastError: unknown;
  for (const base of BRAND_CONFIG.RPC_POOLS.BITCOIN) {
    try {
      const res = await fetchWithTimeout(`${base}${path}`, { method: 'GET' }, 12_000);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as T;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Bitcoin explorer unavailable');
}

export async function fetchBitcoinFeeRate(): Promise<number> {
  try {
    const f = await getJson<{ halfHourFee?: number; fastestFee?: number }>('/v1/fees/recommended');
    return Math.max(1, f.halfHourFee ?? f.fastestFee ?? 10);
  } catch {
    return 10;
  }
}

export async function sendBitcoin(params: {
  privateKey: Uint8Array;
  from: string;
  to: string;
  amountBtc: number;
}): Promise<{ txid: string; feeSats: number }> {
  const { privateKey, from, to, amountBtc } = params;
  const utxos = (
    await getJson<{ txid: string; vout: number; value: number; status?: { confirmed?: boolean } }[]>(
      `/address/${from}/utxo`
    )
  )
    .filter((u) => u.status?.confirmed !== false) // spend confirmed coins only
    .map((u) => ({ txid: u.txid, vout: u.vout, value: u.value }));
  const feeRate = await fetchBitcoinFeeRate();
  const built = buildBitcoinTransaction({
    privateKey,
    utxos,
    to,
    amountSats: Math.round(amountBtc * 1e8),
    feeRateSatPerVb: feeRate,
  });
  let lastError: unknown;
  for (const base of BRAND_CONFIG.RPC_POOLS.BITCOIN) {
    try {
      const res = await fetchWithTimeout(
        `${base}/tx`,
        { method: 'POST', body: built.hex, headers: { 'Content-Type': 'text/plain' } },
        15_000
      );
      if (!res.ok) throw new Error(`Broadcast rejected: ${(await res.text()).slice(0, 160)}`);
      return { txid: built.txid, feeSats: built.feeSats };
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Bitcoin broadcast failed');
}
