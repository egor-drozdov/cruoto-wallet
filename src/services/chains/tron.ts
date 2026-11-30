import { secp256k1 } from '@noble/curves/secp256k1.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { base58check, hex } from '@scure/base';
import { parseUnits } from 'viem';
import { BRAND_CONFIG } from '../../config/brand';
import { fetchWithTimeout } from '../rpc/shared';

const API = BRAND_CONFIG.RPC_POOLS.TRON[0];

interface TronTx {
  txID: string;
  raw_data: unknown;
  raw_data_hex: string;
  [k: string]: unknown;
}

/** Signs a transaction id (already sha256 of raw_data) and returns the 65-byte r||s||v hex TRON expects. */
export function signTronTxId(txId: string, privateKey: Uint8Array): string {
  const rec = secp256k1.sign(hex.decode(txId), privateKey, { prehash: false, format: 'recovered' });
  // noble v2 layout: [recovery, r(32), s(32)]. TRON wants r || s || recovery.
  return hex.encode(rec.slice(1)) + hex.encode(rec.slice(0, 1));
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetchWithTimeout(
    `${API}${path}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
    15_000
  );
  if (!res.ok) throw new Error(`TRON API ${res.status}`);
  return (await res.json()) as T;
}

async function signAndBroadcast(tx: TronTx, privateKey: Uint8Array): Promise<string> {
  const signature = signTronTxId(tx.txID, privateKey);
  const result = await postJson<{ result?: boolean; txid?: string; message?: string; code?: string }>(
    '/wallet/broadcasttransaction',
    { ...tx, signature: [signature] }
  );
  if (!result.result) {
    throw new Error(`TRON broadcast rejected: ${result.code ?? ''} ${result.message ?? ''}`.trim());
  }
  return result.txid ?? tx.txID;
}

export async function sendTrx(params: {
  privateKey: Uint8Array;
  from: string;
  to: string;
  amountTrx: number;
}): Promise<string> {
  const { privateKey, from, to, amountTrx } = params;
  const amountSun = Number(parseUnits(amountTrx.toFixed(6), 6));
  const tx = await postJson<TronTx & { Error?: string }>('/wallet/createtransaction', {
    owner_address: from,
    to_address: to,
    amount: amountSun,
    visible: true,
  });
  if (!tx.txID) throw new Error(tx.Error ?? 'TRON could not create the transaction');
  return signAndBroadcast(tx, privateKey);
}

/** Encodes the ABI arguments of transfer(address,uint256) for a TRON base58 recipient. */
export function encodeTrc20TransferParams(to: string, amount: bigint): string {
  const raw = base58check(sha256).decode(to); // 0x41 + 20 bytes
  if (raw.length !== 21 || raw[0] !== 0x41) throw new Error('Invalid TRON address');
  const addr = new Uint8Array(32);
  addr.set(raw.slice(1), 12);
  const amt = hex.decode(amount.toString(16).padStart(64, '0'));
  return hex.encode(addr) + hex.encode(amt);
}

export async function sendTrc20(params: {
  privateKey: Uint8Array;
  from: string;
  to: string;
  contract: string;
  amount: number;
  decimals: number;
}): Promise<string> {
  const { privateKey, from, to, contract, amount, decimals } = params;
  const units = parseUnits(amount.toFixed(decimals), decimals);
  const res = await postJson<{ result?: { result?: boolean }; transaction?: TronTx }>(
    '/wallet/triggersmartcontract',
    {
      owner_address: from,
      contract_address: contract,
      function_selector: 'transfer(address,uint256)',
      parameter: encodeTrc20TransferParams(to, units),
      fee_limit: 100_000_000, // up to 100 TRX of energy cost
      call_value: 0,
      visible: true,
    }
  );
  if (!res.transaction?.txID) throw new Error('TRON could not build the token transfer');
  return signAndBroadcast(res.transaction, privateKey);
}
