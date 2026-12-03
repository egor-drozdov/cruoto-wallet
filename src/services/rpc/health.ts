import { BRAND_CONFIG } from '../../config/brand';
import type { ChainId } from '../../types/wallet';
import { fetchWithTimeout } from './shared';

/** Lightweight per-network connection check for the status sheet. */

export type NetLevel = 'up' | 'degraded' | 'down';

export interface NetworkHealth {
  chain: ChainId;
  level: NetLevel;
  /** Latency of the node that answered (0 when every node failed). */
  latencyMs: number;
  /** Latest block / masterchain seqno / height reported by the node. */
  block: number | null;
  /** How many nodes were tried (failover is always exhausted before "down"). */
  nodesTried: number;
  nodesTotal: number;
  checkedAt: number;
}

export const HEALTH_CHAINS: ChainId[] = ['TON', 'ETHEREUM', 'BASE', 'ARBITRUM', 'BNB', 'POLYGON', 'TRON', 'BITCOIN'];

export const SLOW_MS = 1500;
export const HEALTH_TTL_MS = 60_000;
const PROBE_TIMEOUT_MS = 5_000;

export type ProbeResult = { latencyMs: number; block: number | null };
export type Probe = (chain: ChainId, url: string, timeoutMs: number) => Promise<ProbeResult>;

/** Level of a network from what the check found. Pure; unit tested. */
export function classifyLevel(ok: boolean, latencyMs: number, failedBefore: number): NetLevel {
  if (!ok) return 'down';
  if (failedBefore > 0 || latencyMs > SLOW_MS) return 'degraded';
  return 'up';
}

export interface HealthSummary {
  up: number;
  degraded: number;
  down: number;
  total: number;
  overall: NetLevel;
}

/** Rolls the list up: all down = down, any problem = degraded, otherwise up. */
export function summarizeHealth(list: Pick<NetworkHealth, 'level'>[]): HealthSummary {
  const up = list.filter((n) => n.level === 'up').length;
  const degraded = list.filter((n) => n.level === 'degraded').length;
  const down = list.filter((n) => n.level === 'down').length;
  const total = list.length;
  const overall: NetLevel = total > 0 && down === total ? 'down' : down + degraded > 0 ? 'degraded' : 'up';
  return { up, degraded, down, total, overall };
}

function numberOrNull(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** One real request against one node. Throws when the node does not answer properly. */
export const probeNode: Probe = async (chain, url, timeoutMs) => {
  const start = performance.now();
  let block: number | null = null;
  const json = async (res: Response) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- free-form RPC JSON
  };
  const post = (body: unknown, path = '') =>
    fetchWithTimeout(
      url + path,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
      timeoutMs
    );

  if (chain === 'TON') {
    if (url.includes('tonapi.io')) {
      const j = await json(await fetchWithTimeout(`${url}/blockchain/masterchain-head`, { method: 'GET' }, timeoutMs));
      block = numberOrNull(j.seqno);
    } else {
      const j = await json(await post({ id: 1, jsonrpc: '2.0', method: 'getMasterchainInfo', params: {} }));
      block = numberOrNull(j.result?.last?.seqno);
    }
  } else if (chain === 'TRON') {
    const j = await json(await post({}, '/wallet/getnowblock'));
    block = numberOrNull(j.block_header?.raw_data?.number);
  } else if (chain === 'BITCOIN') {
    const res = await fetchWithTimeout(`${url}/blocks/tip/height`, { method: 'GET' }, timeoutMs);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    block = numberOrNull((await res.text()).trim());
  } else {
    const j = await json(await post({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }));
    if (j.error || typeof j.result !== 'string') throw new Error('RPC error');
    block = numberOrNull(parseInt(j.result, 16));
  }
  if (block === null) throw new Error('No block in answer');
  return { latencyMs: Math.max(1, Math.round(performance.now() - start)), block };
};

/**
 * Checks one network. Walks the whole node pool before reporting "down", so one flaky
 * node never turns a network red.
 */
export async function checkNetwork(
  chain: ChainId,
  probe: Probe = probeNode,
  pool: readonly string[] = BRAND_CONFIG.RPC_POOLS[chain],
  timeoutMs = PROBE_TIMEOUT_MS
): Promise<NetworkHealth> {
  let failed = 0;
  for (const url of pool) {
    try {
      const r = await probe(chain, url, timeoutMs);
      return {
        chain,
        level: classifyLevel(true, r.latencyMs, failed),
        latencyMs: r.latencyMs,
        block: r.block,
        nodesTried: failed + 1,
        nodesTotal: pool.length,
        checkedAt: Date.now(),
      };
    } catch {
      failed += 1;
    }
  }
  return { chain, level: 'down', latencyMs: 0, block: null, nodesTried: failed, nodesTotal: pool.length, checkedAt: Date.now() };
}

let cache: { at: number; data: NetworkHealth[] } | null = null;
let inflight: Promise<NetworkHealth[]> | null = null;

export function getCachedHealth(): NetworkHealth[] | null {
  return cache ? cache.data : null;
}

export function clearHealthCache(): void {
  cache = null;
}

/** All 8 networks in parallel, cached for about a minute. `force` skips the cache. */
export async function checkAllNetworks(force = false, probe: Probe = probeNode): Promise<NetworkHealth[]> {
  if (!force && cache && Date.now() - cache.at < HEALTH_TTL_MS) return cache.data;
  if (inflight) return inflight;
  inflight = Promise.all(HEALTH_CHAINS.map((c) => checkNetwork(c, probe)))
    .then((data) => {
      cache = { at: Date.now(), data };
      return data;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}
