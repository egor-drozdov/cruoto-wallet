import { BRAND_CONFIG } from '../../config/brand';
import type { ChainId, RpcHealthStatus } from '../../types/wallet';

export const RPC_TIMEOUT_MS = 8_000;

export const rpcState: Record<ChainId, RpcHealthStatus> = {
  TON: { chain: 'TON', activeUrl: BRAND_CONFIG.RPC_POOLS.TON[0], latencyMs: 0, failoverCount: 0, healthy: true },
  ETHEREUM: { chain: 'ETHEREUM', activeUrl: BRAND_CONFIG.RPC_POOLS.ETHEREUM[0], latencyMs: 0, failoverCount: 0, healthy: true },
  BASE: { chain: 'BASE', activeUrl: BRAND_CONFIG.RPC_POOLS.BASE[0], latencyMs: 0, failoverCount: 0, healthy: true },
  ARBITRUM: { chain: 'ARBITRUM', activeUrl: BRAND_CONFIG.RPC_POOLS.ARBITRUM[0], latencyMs: 0, failoverCount: 0, healthy: true },
  BNB: { chain: 'BNB', activeUrl: BRAND_CONFIG.RPC_POOLS.BNB[0], latencyMs: 0, failoverCount: 0, healthy: true },
  POLYGON: { chain: 'POLYGON', activeUrl: BRAND_CONFIG.RPC_POOLS.POLYGON[0], latencyMs: 0, failoverCount: 0, healthy: true },
  TRON: { chain: 'TRON', activeUrl: BRAND_CONFIG.RPC_POOLS.TRON[0], latencyMs: 0, failoverCount: 0, healthy: true },
  BITCOIN: { chain: 'BITCOIN', activeUrl: BRAND_CONFIG.RPC_POOLS.BITCOIN[0], latencyMs: 0, failoverCount: 0, healthy: true },
};

export function getRpcHealthSnapshot(): RpcHealthStatus[] {
  return Object.values(rpcState);
}

export function areAllRpcNodesDown(): boolean {
  const statuses = Object.values(rpcState);
  return statuses.length > 0 && statuses.every((s) => !s.healthy);
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = RPC_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
