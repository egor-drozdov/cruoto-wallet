import { Address } from '@ton/core';
import { base58check, hex } from '@scure/base';
import { sha256 } from '@noble/hashes/sha2.js';
import { BRAND_CONFIG } from '../../config/brand';
import type { DerivedAccount, EvmChainId, TokenAsset } from '../../types/wallet';
import { callEvmRpcWithFailover } from '../rpc/evm';
import { fetchTonBalanceWithFailover } from '../rpc/ton';
import { fetchWithTimeout, rpcState } from '../rpc/shared';

/** token id -> balance in whole units. Tokens whose lookup failed are simply left out. */
export type BalanceMap = Record<string, number>;

const BALANCE_OF = '0x70a08231';

function hexToUnits(hex: unknown, decimals: number): number | null {
  if (typeof hex !== 'string' || !hex.startsWith('0x')) return null;
  try {
    const raw = hex === '0x' ? 0n : BigInt(hex);
    return Number(raw) / 10 ** decimals;
  } catch {
    return null;
  }
}

async function evmBalances(chain: EvmChainId, address: string, tokens: TokenAsset[]): Promise<BalanceMap> {
  const out: BalanceMap = {};
  const padded = address.toLowerCase().replace('0x', '').padStart(64, '0');
  await Promise.all(
    tokens.map(async (t) => {
      const res =
        t.contractAddress === 'native'
          ? await callEvmRpcWithFailover(chain, 'eth_getBalance', [address, 'latest'])
          : await callEvmRpcWithFailover(chain, 'eth_call', [
              { to: t.contractAddress, data: BALANCE_OF + padded },
              'latest',
            ]);
      const v = hexToUnits(res, t.decimals);
      if (v !== null) out[t.id] = v;
    })
  );
  return out;
}

async function tonBalances(address: string, tokens: TokenAsset[]): Promise<BalanceMap> {
  const out: BalanceMap = {};
  const native = tokens.find((t) => t.contractAddress.startsWith('EQAAAAAAAA') || t.id === 'ton-native');
  const jettons = tokens.filter((t) => t.id !== 'ton-native' && t.contractAddress !== 'Pre-Launch');
  const tasks: Promise<void>[] = [];
  if (native) {
    tasks.push(
      fetchTonBalanceWithFailover(address)
        .then((v) => {
          if (Number.isFinite(v)) out[native.id] = v;
        })
        .catch(() => undefined)
    );
  }
  if (jettons.length > 0) {
    tasks.push(
      (async () => {
        const res = await fetchWithTimeout(
          `${BRAND_CONFIG.RPC_POOLS.TON[0]}/accounts/${encodeURIComponent(address)}/jettons`,
          { method: 'GET' }
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          balances?: { balance: string; jetton: { address: string; decimals: number } }[];
        };
        const held = new Map<string, { balance: string; decimals: number }>();
        for (const b of data.balances ?? []) {
          try {
            held.set(Address.parse(b.jetton.address).toRawString(), {
              balance: b.balance,
              decimals: b.jetton.decimals,
            });
          } catch {
            // skip entries with an unparsable address
          }
        }
        for (const t of jettons) {
          try {
            const entry = held.get(Address.parse(t.contractAddress).toRawString());
            out[t.id] = entry ? Number(entry.balance) / 10 ** (entry.decimals ?? t.decimals) : 0;
          } catch {
            // token address not a valid TON address: leave it out
          }
        }
      })().catch(() => undefined)
    );
  }
  await Promise.all(tasks);
  return out;
}

async function tronBalances(address: string, tokens: TokenAsset[]): Promise<BalanceMap> {
  const out: BalanceMap = {};
  const start = performance.now();
  try {
    const url = `${BRAND_CONFIG.RPC_POOLS.TRON[0]}/v1/accounts/${encodeURIComponent(address)}`;
    let res = await fetchWithTimeout(url, { method: 'GET' });
    // TronGrid without an API key answers 429 when asked too often: wait a moment and try once more.
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1200));
      res = await fetchWithTimeout(url, { method: 'GET' });
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = (await res.json()) as {
      data?: { balance?: number; trc20?: Record<string, string>[] }[];
    };
    const acc = json.data?.[0];
    const trc20 = new Map<string, string>();
    for (const row of acc?.trc20 ?? []) for (const [k, v] of Object.entries(row)) trc20.set(k, v);
    for (const t of tokens) {
      if (t.contractAddress === 'native') out[t.id] = (acc?.balance ?? 0) / 10 ** t.decimals;
      else out[t.id] = Number(trc20.get(t.contractAddress) ?? 0) / 10 ** t.decimals;
    }
    rpcState.TRON = {
      ...rpcState.TRON,
      latencyMs: Math.max(5, Math.round(performance.now() - start)),
      healthy: true,
    };
  } catch {
    const fallback = await tronBalancesFromFullNode(address, tokens);
    if (fallback) return fallback;
    rpcState.TRON = { ...rpcState.TRON, healthy: false };
  }
  return out;
}

/** Reads TRX and TRC-20 balances from a plain TRON full node (no API key, no rate-limited index). */
async function tronBalancesFromFullNode(address: string, tokens: TokenAsset[]): Promise<BalanceMap | null> {
  const node = BRAND_CONFIG.RPC_POOLS.TRON[1];
  if (!node) return null;
  const post = async (path: string, body: unknown) => {
    const res = await fetchWithTimeout(`${node}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  };
  try {
    const out: BalanceMap = {};
    const ownerHex = hex.encode(base58check(sha256).decode(address)).slice(2).padStart(64, '0');
    await Promise.all(
      tokens.map(async (t) => {
        if (t.contractAddress === 'native') {
          const acc = (await post('/wallet/getaccount', { address, visible: true })) as { balance?: number };
          out[t.id] = (acc.balance ?? 0) / 10 ** t.decimals;
        } else {
          const r = (await post('/wallet/triggerconstantcontract', {
            owner_address: address,
            contract_address: t.contractAddress,
            function_selector: 'balanceOf(address)',
            parameter: ownerHex,
            visible: true,
          })) as { constant_result?: string[] };
          const raw = r.constant_result?.[0];
          if (raw) out[t.id] = Number(BigInt('0x' + raw)) / 10 ** t.decimals;
        }
      })
    );
    rpcState.TRON = { ...rpcState.TRON, activeUrl: node, healthy: true };
    return out;
  } catch {
    return null;
  }
}

async function bitcoinBalance(address: string, token: TokenAsset): Promise<BalanceMap> {
  for (const base of BRAND_CONFIG.RPC_POOLS.BITCOIN) {
    const start = performance.now();
    try {
      const res = await fetchWithTimeout(`${base}/address/${address}`, { method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        chain_stats: { funded_txo_sum: number; spent_txo_sum: number };
        mempool_stats?: { funded_txo_sum: number; spent_txo_sum: number };
      };
      const confirmed = json.chain_stats.funded_txo_sum - json.chain_stats.spent_txo_sum;
      const pending = json.mempool_stats ? json.mempool_stats.funded_txo_sum - json.mempool_stats.spent_txo_sum : 0;
      rpcState.BITCOIN = {
        ...rpcState.BITCOIN,
        activeUrl: base,
        latencyMs: Math.max(5, Math.round(performance.now() - start)),
        healthy: true,
      };
      return { [token.id]: (confirmed + pending) / 1e8 };
    } catch {
      // try the next explorer
    }
  }
  rpcState.BITCOIN = { ...rpcState.BITCOIN, healthy: false };
  return {};
}

/**
 * Reads every balance the wallet can show for one account. Read-only: nothing here signs or sends.
 */
export async function fetchBalances(account: DerivedAccount, tokens: TokenAsset[]): Promise<BalanceMap> {
  const on = (chain: TokenAsset['chain']) => tokens.filter((t) => t.chain === chain);
  const jobs: Promise<BalanceMap>[] = [];
  if (account.tonAddress) jobs.push(tonBalances(account.tonAddress, on('TON')));
  (['ETHEREUM', 'BASE', 'ARBITRUM', 'BNB', 'POLYGON'] as EvmChainId[]).forEach((c) => {
    const list = on(c);
    if (account.evmAddress && list.length > 0) jobs.push(evmBalances(c, account.evmAddress, list));
  });
  if (account.tronAddress && on('TRON').length > 0) jobs.push(tronBalances(account.tronAddress, on('TRON')));
  const btc = on('BITCOIN')[0];
  if (account.btcAddress && btc) jobs.push(bitcoinBalance(account.btcAddress, btc));

  const settled = await Promise.allSettled(jobs);
  const out: BalanceMap = {};
  for (const r of settled) if (r.status === 'fulfilled') Object.assign(out, r.value);
  return out;
}

/**
 * A watched (read-only) address as an account with only one network filled in,
 * so balances and history can be read with the same code as for the user's own wallet.
 */
export function watchAsAccount(w: { address: string; chain: 'TON' | 'EVM' | 'TRON' | 'BITCOIN'; label: string }): DerivedAccount {
  return {
    index: -1,
    name: w.label,
    tonAddress: w.chain === 'TON' ? w.address : '',
    evmAddress: w.chain === 'EVM' ? w.address : '',
    tronAddress: w.chain === 'TRON' ? w.address : undefined,
    btcAddress: w.chain === 'BITCOIN' ? w.address : undefined,
  };
}
