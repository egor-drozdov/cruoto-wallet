export type ThemeMode = 'dark' | 'light' | 'auto' | 'vip-gold' | 'vip-neon';
export type DisplayCurrency = 'USD' | 'EUR' | 'KZT' | 'TRY' | 'GBP';
export type EvmChainId = 'ETHEREUM' | 'BASE' | 'ARBITRUM' | 'BNB' | 'POLYGON';
/** Networks the wallet can hold funds on. */
export type ChainId = 'TON' | EvmChainId | 'TRON' | 'BITCOIN';
/** Networks a listed coin can live on; OTHER is a market-only coin the wallet cannot hold yet. */
export type CoinChain = ChainId | 'OTHER';
export type ActiveTab = 'wallet' | 'swap' | 'earn' | 'bonuses' | 'cru';
export type ChartTimeframe = '24H' | '1W' | '1M' | '3M' | '6M' | '1Y';
export type ChartStyle = 'line' | 'candles' | 'ohlc';

export interface DerivedAccount {
  index: number;
  name: string;
  tonAddress: string; // Standard TON WalletContractV5R1 (W5)
  evmAddress: string; // Standard BIP-44 EVM EOA
  tronAddress?: string; // BIP-44 m/44'/195'/0'/0/i (older sessions may not have it until next unlock)
  btcAddress?: string; // BIP-84 native segwit m/84'/0'/0'/0/i
  isDecoy?: boolean;
}

export interface WatchOnlyAccount {
  id: string;
  label: string;
  address: string;
  chain: 'TON' | 'EVM' | 'TRON' | 'BITCOIN';
  cachedUsdValue: number;
}

export interface TokenAsset {
  id: string;
  symbol: string;
  name: string;
  chain: CoinChain;
  contractAddress: string;
  decimals: number;
  balance: number;
  priceUsd: number;
  change24h: number;
  verified: boolean;
  isFakeCopycat?: boolean;
  logoColor: string;
  coingeckoId?: string;
}

export interface NftAsset {
  id: string;
  name: string;
  collection: string;
  chain: 'TON' | 'BASE' | 'ETHEREUM';
  isTelegramGift?: boolean;
  floorPriceUsd: number;
  emoji: string;
}

export interface TxRecord {
  id: string;
  hash: string;
  type: 'send' | 'receive' | 'swap' | 'earn' | 'fragment' | 'gift' | 'multisend';
  chain: CoinChain;
  status: 'confirmed' | 'pending' | 'failed' | 'simulated';
  timestamp: number;
  from: string;
  to: string;
  symbol: string;
  amount: number;
  usdValue: number;
  networkFeeNative: number;
  networkFeeSymbol: string;
  networkFeeUsd: number;
  tonExcessGasRefunded?: number; // 0xd53276db refund
  dexRoute?: string;
  interfaceFeeUsd?: number;
  memo?: string;
  nonce?: number;
}

export interface AddressBookContact {
  id: string;
  name: string;
  address: string;
  chain: 'TON' | 'EVM' | 'TRON' | 'BITCOIN';
  defaultMemo?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  emoji: string;
  targetUsd: number;
  currentUsd: number;
  protocolId: string;
  protocolName: string;
  historicalApy: number;
  chain: ChainId;
  createdAt: number;
}

export interface PaperPosition {
  id: string;
  symbol: string;
  side: 'LONG' | 'SHORT';
  orderType: 'MARKET' | 'LIMIT';
  entryPrice: number;
  sizeUsd: number;
  takeProfit?: number;
  stopLoss?: number;
  openedAt: number;
  status: 'open' | 'closed';
  closedPnlUsd?: number;
}

export interface LimitOrder {
  id: string;
  fromSymbol: string;
  toSymbol: string;
  amountIn: number;
  triggerPriceUsd: number;
  orderKind: 'LIMIT' | 'TAKE_PROFIT' | 'STOP_LOSS';
  protocol: string;
  createdAt: number;
  status: 'active' | 'cancelled';
}

export interface EarnProtocol {
  id: string;
  name: string;
  tokenSymbol: string;
  depositAsset: string;
  chain: ChainId;
  category: 'Liquid Staking' | 'LP Vault' | 'Stablecoin Yield' | 'Lending' | 'Fixed Yield';
  historicalApy: number;
  tvlBillions: number;
  withdrawalSpeed: 'Instant' | '1-3 Days' | 'At Maturity';
  contractUrl: string;
  description: string;
  riskNote: string;
}

export interface QuestItem {
  id: string;
  title: string;
  description: string;
  rewardCru: number;
  completed: boolean;
  lastClaimedAt?: number;
  repeatable24h?: boolean;
}

export interface RpcHealthStatus {
  chain: ChainId;
  activeUrl: string;
  latencyMs: number;
  failoverCount: number;
  healthy: boolean;
}

export interface EncryptedVaultBlob {
  version: number;
  iterations?: number;
  salt: string;
  iv: string;
  ciphertext: string;
  decoySalt?: string;
  decoyIv?: string;
  decoyCiphertext?: string;
  createdAt: number;
}

export interface GasStatus {
  level: 'low' | 'normal' | 'congested';
  tonFeeUsd: number;
  evmGwei: number;
  baseFeeUsd: number;
}
