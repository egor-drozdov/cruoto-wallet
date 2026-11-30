import { BRAND_CONFIG } from '../../config/brand';
import type { GasStatus } from '../../types/wallet';
import { fetchWithTimeout, rpcState } from './shared';

export async function callEvmRpcWithFailover(
  chain: 'ETHEREUM' | 'BASE' | 'ARBITRUM',
  method: string,
  params: unknown[]
): Promise<unknown> {
  const endpoints = BRAND_CONFIG.RPC_POOLS[chain];
  for (let i = 0; i < endpoints.length; i++) {
    const url = endpoints[i];
    const start = performance.now();
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { result?: unknown; error?: unknown };
      if (json.error) throw new Error('RPC Error');
      const latency = Math.max(5, Math.round(performance.now() - start));
      rpcState[chain] = {
        chain,
        activeUrl: url,
        latencyMs: latency,
        failoverCount: rpcState[chain].failoverCount + (i > 0 ? 1 : 0),
        healthy: true,
      };
      return json.result;
    } catch {
      rpcState[chain].failoverCount += 1;
    }
  }
  rpcState[chain].healthy = false;
  return null;
}

export async function fetchLiveGasStatus(): Promise<GasStatus> {
  try {
    const gweiHex = await callEvmRpcWithFailover('ETHEREUM', 'eth_gasPrice', []);
    const gwei = typeof gweiHex === 'string' ? Math.round(Number(BigInt(gweiHex)) / 1e9) : 14;
    const level: GasStatus['level'] = gwei < 20 ? 'low' : gwei < 45 ? 'normal' : 'congested';
    return { level, tonFeeUsd: 0.003, evmGwei: Math.max(1, gwei), baseFeeUsd: 0.002 };
  } catch {
    return { level: 'normal', tonFeeUsd: 0.003, evmGwei: 15, baseFeeUsd: 0.002 };
  }
}
