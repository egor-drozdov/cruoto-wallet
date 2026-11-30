import type { AddressFamily } from '../addressing';
import type { ChainId, DerivedAccount } from '../../types/wallet';

export interface NetworkInfo {
  id: ChainId;
  label: string;
  family: AddressFamily;
  nativeSymbol: string;
  /** Symbol whose icon represents the network. */
  iconSymbol: string;
  /** Address on this network for a given account (null if the account predates the network). */
  addressOf: (acc: DerivedAccount) => string | null;
  addressUrl: (address: string) => string;
  txUrl: (hash: string) => string;
  /** Typical transfer cost shown as a hint before sending (USD). */
  typicalFeeUsd: string;
}

export const NETWORKS: Record<ChainId, NetworkInfo> = {
  TON: {
    id: 'TON',
    label: 'TON',
    family: 'TON',
    nativeSymbol: 'TON',
    iconSymbol: 'TON',
    addressOf: (a) => a.tonAddress,
    addressUrl: (x) => `https://tonviewer.com/${x}`,
    txUrl: (h) => `https://tonviewer.com/transaction/${h}`,
    typicalFeeUsd: '~0.01',
  },
  ETHEREUM: {
    id: 'ETHEREUM',
    label: 'Ethereum',
    family: 'EVM',
    nativeSymbol: 'ETH',
    iconSymbol: 'ETH',
    addressOf: (a) => a.evmAddress,
    addressUrl: (x) => `https://etherscan.io/address/${x}`,
    txUrl: (h) => `https://etherscan.io/tx/${h}`,
    typicalFeeUsd: '0.3–3',
  },
  BASE: {
    id: 'BASE',
    label: 'Base',
    family: 'EVM',
    nativeSymbol: 'ETH',
    iconSymbol: 'BASE',
    addressOf: (a) => a.evmAddress,
    addressUrl: (x) => `https://basescan.org/address/${x}`,
    txUrl: (h) => `https://basescan.org/tx/${h}`,
    typicalFeeUsd: '<0.05',
  },
  ARBITRUM: {
    id: 'ARBITRUM',
    label: 'Arbitrum',
    family: 'EVM',
    nativeSymbol: 'ETH',
    iconSymbol: 'ARB',
    addressOf: (a) => a.evmAddress,
    addressUrl: (x) => `https://arbiscan.io/address/${x}`,
    txUrl: (h) => `https://arbiscan.io/tx/${h}`,
    typicalFeeUsd: '<0.1',
  },
  BNB: {
    id: 'BNB',
    label: 'BNB Chain',
    family: 'EVM',
    nativeSymbol: 'BNB',
    iconSymbol: 'BNB',
    addressOf: (a) => a.evmAddress,
    addressUrl: (x) => `https://bscscan.com/address/${x}`,
    txUrl: (h) => `https://bscscan.com/tx/${h}`,
    typicalFeeUsd: '~0.05',
  },
  POLYGON: {
    id: 'POLYGON',
    label: 'Polygon',
    family: 'EVM',
    nativeSymbol: 'POL',
    iconSymbol: 'POL',
    addressOf: (a) => a.evmAddress,
    addressUrl: (x) => `https://polygonscan.com/address/${x}`,
    txUrl: (h) => `https://polygonscan.com/tx/${h}`,
    typicalFeeUsd: '<0.05',
  },
  TRON: {
    id: 'TRON',
    label: 'TRON',
    family: 'TRON',
    nativeSymbol: 'TRX',
    iconSymbol: 'TRX',
    addressOf: (a) => a.tronAddress ?? null,
    addressUrl: (x) => `https://tronscan.org/#/address/${x}`,
    txUrl: (h) => `https://tronscan.org/#/transaction/${h}`,
    typicalFeeUsd: '1–5 (USDT)',
  },
  BITCOIN: {
    id: 'BITCOIN',
    label: 'Bitcoin',
    family: 'BITCOIN',
    nativeSymbol: 'BTC',
    iconSymbol: 'BTC',
    addressOf: (a) => a.btcAddress ?? null,
    addressUrl: (x) => `https://mempool.space/address/${x}`,
    txUrl: (h) => `https://mempool.space/tx/${h}`,
    typicalFeeUsd: '0.5–3',
  },
};

export const NETWORK_ORDER: ChainId[] = [
  'TON',
  'ETHEREUM',
  'BASE',
  'ARBITRUM',
  'BNB',
  'POLYGON',
  'TRON',
  'BITCOIN',
];

export function networkLabel(chain: string): string {
  return NETWORKS[chain as ChainId]?.label ?? chain;
}
