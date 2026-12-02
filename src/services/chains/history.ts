import { Address } from '@ton/core';
import { sha256 } from '@noble/hashes/sha2.js';
import { base58check, hex } from '@scure/base';
import { BRAND_CONFIG } from '../../config/brand';
import type { DerivedAccount, TxRecord } from '../../types/wallet';
import { fetchWithTimeout } from '../rpc/shared';
import { DEFAULT_TOKENS } from './catalog';

/**
 * Spam protection, like MetaMask's default: token transfers are shown only for tokens in the wallet's
 * curated catalogue. Unknown "airdrop" tokens (often scams or address-poisoning bait) are hidden.
 */
const KNOWN_EVM = new Set(
  DEFAULT_TOKENS.filter((t) => /^0x/.test(t.contractAddress)).map((t) => t.contractAddress.toLowerCase())
);
const KNOWN_TRON = new Set(DEFAULT_TOKENS.filter((t) => t.chain === 'TRON').map((t) => t.contractAddress));
const KNOWN_TON = new Set(
  DEFAULT_TOKENS.filter((t) => t.chain === 'TON' && t.id !== 'ton-native')
    .map((t) => {
      try {
        return Address.parse(t.contractAddress).toRawString();
      } catch {
        return '';
      }
    })
    .filter(Boolean)
);

/**
 * Transaction history read from the networks themselves, so incoming transfers (and transfers made in
 * other wallets) show up too, like in MetaMask. Read-only. Each source failing just means fewer rows.
 */

type ChainTx = Omit<TxRecord, 'id'>;

function base(partial: Partial<ChainTx> & Pick<ChainTx, 'hash' | 'chain' | 'type' | 'symbol' | 'amount' | 'timestamp'>): ChainTx {
  return {
    status: 'confirmed',
    from: '',
    to: '',
    usdValue: 0,
    networkFeeNative: 0,
    networkFeeSymbol: '',
    networkFeeUsd: 0,
    ...partial,
  };
}

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetchWithTimeout(url, { method: 'GET' }, 12_000);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// ---------- TON (tonapi events) ----------
interface TonEvent {
  event_id: string;
  timestamp: number;
  actions: {
    type: string;
    status: string;
    TonTransfer?: { sender: { address: string }; recipient: { address: string }; amount: number };
    JettonTransfer?: {
      sender?: { address: string };
      recipient?: { address: string };
      amount: string;
      jetton: { symbol: string; decimals: number; address?: string };
    };
  }[];
}

export function parseTonEvents(events: TonEvent[], myAddress: string): ChainTx[] {
  let me: string;
  try {
    me = Address.parse(myAddress).toRawString();
  } catch {
    return [];
  }
  const out: ChainTx[] = [];
  for (const ev of events) {
    for (const a of ev.actions) {
      const status = a.status === 'ok' ? 'confirmed' : 'failed';
      if (a.type === 'TonTransfer' && a.TonTransfer) {
        const t = a.TonTransfer;
        const incoming = t.recipient.address === me;
        out.push(
          base({
            hash: ev.event_id,
            chain: 'TON',
            type: incoming ? 'receive' : 'send',
            symbol: 'TON',
            amount: t.amount / 1e9,
            timestamp: ev.timestamp * 1000,
            from: t.sender.address,
            to: t.recipient.address,
            status,
          })
        );
      } else if (a.type === 'JettonTransfer' && a.JettonTransfer) {
        const t = a.JettonTransfer;
        if (!t.jetton.address || !KNOWN_TON.has(t.jetton.address)) continue;
        const incoming = t.recipient?.address === me;
        out.push(
          base({
            hash: ev.event_id,
            chain: 'TON',
            type: incoming ? 'receive' : 'send',
            symbol: t.jetton.symbol,
            amount: Number(t.amount) / 10 ** t.jetton.decimals,
            timestamp: ev.timestamp * 1000,
            from: t.sender?.address ?? '',
            to: t.recipient?.address ?? '',
            status,
          })
        );
      }
    }
  }
  return out;
}

async function tonHistory(address: string): Promise<ChainTx[]> {
  const data = await getJson<{ events?: TonEvent[] }>(
    `${BRAND_CONFIG.RPC_POOLS.TON[0]}/accounts/${encodeURIComponent(address)}/events?limit=20`
  );
  return data?.events ? parseTonEvents(data.events, address) : [];
}

// ---------- Ethereum (Blockscout) ----------
async function ethereumHistory(address: string): Promise<ChainTx[]> {
  const me = address.toLowerCase();
  const [txs, tokens] = await Promise.all([
    getJson<{ items?: { hash: string; from: { hash: string }; to: { hash: string } | null; value: string; timestamp: string; status: string }[] }>(
      `https://eth.blockscout.com/api/v2/addresses/${address}/transactions`
    ),
    getJson<{ items?: { transaction_hash?: string; tx_hash?: string; from: { hash: string }; to: { hash: string }; total: { value: string; decimals: string }; token: { symbol: string; address?: string; address_hash?: string }; timestamp: string }[] }>(
      `https://eth.blockscout.com/api/v2/addresses/${address}/token-transfers?type=ERC-20`
    ),
  ]);
  const out: ChainTx[] = [];
  for (const t of txs?.items ?? []) {
    const value = Number(t.value) / 1e18;
    if (!(value > 0)) continue; // contract calls without ETH are shown via token transfers
    out.push(
      base({
        hash: t.hash,
        chain: 'ETHEREUM',
        type: t.from.hash.toLowerCase() === me ? 'send' : 'receive',
        symbol: 'ETH',
        amount: value,
        timestamp: Date.parse(t.timestamp),
        from: t.from.hash,
        to: t.to?.hash ?? '',
        status: t.status === 'ok' ? 'confirmed' : 'failed',
      })
    );
  }
  for (const t of tokens?.items ?? []) {
    const contract = (t.token.address_hash ?? t.token.address ?? '').toLowerCase();
    if (!KNOWN_EVM.has(contract)) continue;
    out.push(
      base({
        hash: t.transaction_hash ?? t.tx_hash ?? '',
        chain: 'ETHEREUM',
        type: t.from.hash.toLowerCase() === me ? 'send' : 'receive',
        symbol: t.token.symbol,
        amount: Number(t.total.value) / 10 ** Number(t.total.decimals || 18),
        timestamp: Date.parse(t.timestamp),
        from: t.from.hash,
        to: t.to.hash,
      })
    );
  }
  return out;
}

// ---------- TRON (TronGrid) ----------
function tronHexToBase58(h: string): string {
  try {
    return base58check(sha256).encode(hex.decode(h));
  } catch {
    return h;
  }
}

async function tronHistory(address: string): Promise<ChainTx[]> {
  const api = BRAND_CONFIG.RPC_POOLS.TRON[0];
  const [trc20, trx] = await Promise.all([
    getJson<{ data?: { transaction_id: string; from: string; to: string; value: string; token_info: { symbol: string; decimals: number; address?: string }; block_timestamp: number }[] }>(
      `${api}/v1/accounts/${address}/transactions/trc20?limit=20`
    ),
    getJson<{ data?: { txID: string; block_timestamp: number; ret?: { contractRet?: string }[]; raw_data: { contract: { type: string; parameter: { value: { amount?: number; owner_address?: string; to_address?: string } } }[] } }[] }>(
      `${api}/v1/accounts/${address}/transactions?limit=20`
    ),
  ]);
  const out: ChainTx[] = [];
  for (const t of trc20?.data ?? []) {
    if (!t.token_info.address || !KNOWN_TRON.has(t.token_info.address)) continue;
    out.push(
      base({
        hash: t.transaction_id,
        chain: 'TRON',
        type: t.from === address ? 'send' : 'receive',
        symbol: t.token_info.symbol,
        amount: Number(t.value) / 10 ** t.token_info.decimals,
        timestamp: t.block_timestamp,
        from: t.from,
        to: t.to,
      })
    );
  }
  for (const t of trx?.data ?? []) {
    const c = t.raw_data.contract[0];
    if (c?.type !== 'TransferContract') continue;
    const v = c.parameter.value;
    const from = v.owner_address ? tronHexToBase58(v.owner_address) : '';
    out.push(
      base({
        hash: t.txID,
        chain: 'TRON',
        type: from === address ? 'send' : 'receive',
        symbol: 'TRX',
        amount: (v.amount ?? 0) / 1e6,
        timestamp: t.block_timestamp,
        from,
        to: v.to_address ? tronHexToBase58(v.to_address) : '',
        status: t.ret?.[0]?.contractRet && t.ret[0].contractRet !== 'SUCCESS' ? 'failed' : 'confirmed',
      })
    );
  }
  return out;
}

// ---------- Bitcoin (mempool.space) ----------
interface BtcTx {
  txid: string;
  status: { confirmed: boolean; block_time?: number };
  vin: { prevout?: { scriptpubkey_address?: string; value: number } }[];
  vout: { scriptpubkey_address?: string; value: number }[];
}

export function parseBitcoinTxs(txs: BtcTx[], address: string): ChainTx[] {
  return txs.map((t) => {
    const spent = t.vin.reduce((s, i) => s + (i.prevout?.scriptpubkey_address === address ? i.prevout.value : 0), 0);
    const received = t.vout.reduce((s, o) => s + (o.scriptpubkey_address === address ? o.value : 0), 0);
    const net = received - spent;
    const counterparty =
      net >= 0
        ? t.vin.find((i) => i.prevout?.scriptpubkey_address !== address)?.prevout?.scriptpubkey_address ?? ''
        : t.vout.find((o) => o.scriptpubkey_address !== address)?.scriptpubkey_address ?? '';
    return base({
      hash: t.txid,
      chain: 'BITCOIN',
      type: net >= 0 ? 'receive' : 'send',
      symbol: 'BTC',
      amount: Math.abs(net) / 1e8,
      timestamp: (t.status.block_time ?? Math.floor(Date.now() / 1000)) * 1000,
      from: net >= 0 ? counterparty : address,
      to: net >= 0 ? address : counterparty,
      status: t.status.confirmed ? 'confirmed' : 'pending',
    });
  });
}

async function bitcoinHistory(address: string): Promise<ChainTx[]> {
  for (const b of BRAND_CONFIG.RPC_POOLS.BITCOIN) {
    const data = await getJson<BtcTx[]>(`${b}/address/${address}/txs`);
    if (data) return parseBitcoinTxs(data, address);
  }
  return [];
}

/** Recent on-chain history for an account across the networks that have a free, browser-friendly API. */
export async function fetchChainHistory(account: DerivedAccount): Promise<ChainTx[]> {
  const jobs: Promise<ChainTx[]>[] = [];
  if (account.tonAddress) jobs.push(tonHistory(account.tonAddress));
  if (account.evmAddress) jobs.push(ethereumHistory(account.evmAddress));
  if (account.tronAddress) jobs.push(tronHistory(account.tronAddress));
  if (account.btcAddress) jobs.push(bitcoinHistory(account.btcAddress));
  const results = await Promise.allSettled(jobs);
  const all = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  const rows = all.filter((t) => t.hash && Number.isFinite(t.timestamp)).sort((a, b) => b.timestamp - a.timestamp);
  if (account.index >= 0) {
    // Remember who the user's own wallet really sent to, for the address-poisoning check in Send.
    // Only outgoing transfers count: incoming dust from a lookalike address is exactly the bait.
    for (const t of rows) if (t.type === 'send' && t.to) knownRecipients.add(t.to);
  }
  return rows;
}

const knownRecipients = new Set<string>();
/** Addresses this wallet has sent to, as seen in network history during this session. */
export function pastRecipients(): string[] {
  return [...knownRecipients];
}
