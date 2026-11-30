import { BRAND_CONFIG } from '../../config/brand';
import type { DisplayCurrency, EarnProtocol, TokenAsset } from '../../types/wallet';
import { fetchWithTimeout, RPC_TIMEOUT_MS } from './shared';

export const CURRENCY_RATES: Record<DisplayCurrency, { symbol: string; rate: number; label: string }> = {
  USD: { symbol: '$', rate: 1, label: 'USD' },
  EUR: { symbol: '€', rate: 0.92, label: 'EUR' },
  KZT: { symbol: '₸', rate: 495, label: 'KZT' },
  TRY: { symbol: '₺', rate: 34.8, label: 'TRY' },
  GBP: { symbol: '£', rate: 0.79, label: 'GBP' },
};

export function formatCurrency(usdAmount: number, currency: DisplayCurrency, hide = false): string {
  if (hide) return '••••••';
  if (!Number.isFinite(usdAmount)) return `${CURRENCY_RATES[currency].symbol}0.00`;
  const cfg = CURRENCY_RATES[currency];
  const converted = usdAmount * cfg.rate;
  const abs = Math.abs(converted);
  const formatted =
    abs === 0
      ? '0.00'
      : abs >= 1000
      ? converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : abs >= 1
      ? converted.toFixed(2)
      : converted.toFixed(4);
  return `${cfg.symbol}${formatted}`;
}

export const DEFAULT_TOKENS: TokenAsset[] = [
  {
    id: 'ton-native',
    symbol: 'TON',
    name: 'Toncoin',
    chain: 'TON',
    contractAddress: 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c',
    decimals: 9,
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    verified: true,
    logoColor: '#0098EA',
    coingeckoId: 'the-open-network',
  },
  {
    id: 'usdt-ton',
    symbol: 'USDT',
    name: 'Tether USD (TON W5 Gasless)',
    chain: 'TON',
    contractAddress: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs',
    decimals: 6,
    balance: 0,
    priceUsd: 1.0,
    change24h: 0,
    verified: true,
    logoColor: '#26A17B',
    coingeckoId: 'tether',
  },
  {
    id: 'cru-ton',
    symbol: 'CRU',
    name: 'Cruoto Loyalty Utility Token',
    chain: 'TON',
    contractAddress: BRAND_CONFIG.CRU_JETTON_MASTER ?? 'Pre-Launch',
    decimals: 9,
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    verified: true,
    logoColor: '#F59E0B',
  },
  {
    id: 'eth-base',
    symbol: 'ETH',
    name: 'Ethereum (Base)',
    chain: 'BASE',
    contractAddress: 'native',
    decimals: 18,
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    verified: true,
    logoColor: '#627EEA',
    coingeckoId: 'ethereum',
  },
  {
    id: 'usdc-base',
    symbol: 'USDC',
    name: 'USD Coin (Base)',
    chain: 'BASE',
    contractAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    decimals: 6,
    balance: 0,
    priceUsd: 1.0,
    change24h: 0,
    verified: true,
    logoColor: '#2775CA',
    coingeckoId: 'usd-coin',
  },
  {
    id: 'arb-eth',
    symbol: 'ARB',
    name: 'Arbitrum',
    chain: 'ARBITRUM',
    contractAddress: '0x912CE59144191C1204E64559FE8253a0e49E6548',
    decimals: 18,
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    verified: true,
    logoColor: '#28A0F0',
    coingeckoId: 'arbitrum',
  },
  {
    id: 'not-ton',
    symbol: 'NOT',
    name: 'Notcoin',
    chain: 'TON',
    contractAddress: 'EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT',
    decimals: 9,
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    verified: true,
    logoColor: '#64748B',
    coingeckoId: 'notcoin',
  },
  {
    id: 'btc-wrapped',
    symbol: 'WBTC',
    name: 'Wrapped Bitcoin',
    chain: 'ETHEREUM',
    contractAddress: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599',
    decimals: 8,
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    verified: true,
    logoColor: '#F7931A',
    coingeckoId: 'wrapped-bitcoin',
  },
];

export async function fetchLiveMarketPrices(): Promise<{
  prices: Record<string, { usd: number; change24h: number }>;
  ok: boolean;
}> {
  const ids = DEFAULT_TOKENS.map((t) => t.coingeckoId).filter(Boolean).join(',');
  try {
    const res = await fetchWithTimeout(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
      { method: 'GET' },
      RPC_TIMEOUT_MS
    );
    if (!res.ok) throw new Error('Rate limited');
    const data = (await res.json()) as Record<string, { usd?: number; usd_24h_change?: number }>;
    const prices: Record<string, { usd: number; change24h: number }> = {};
    for (const [k, v] of Object.entries(data)) {
      if (typeof v.usd === 'number') {
        prices[k] = { usd: v.usd, change24h: Number((v.usd_24h_change ?? 0).toFixed(2)) };
      }
    }
    return { prices, ok: Object.keys(prices).length > 0 };
  } catch {
    return { prices: {}, ok: false };
  }
}

export const EARN_PROTOCOLS: EarnProtocol[] = [
  {
    id: 'tonstakers',
    name: 'Tonstakers',
    tokenSymbol: 'tsTON',
    depositAsset: 'TON',
    chain: 'TON',
    category: 'Liquid Staking',
    historicalApy: 4.2,
    tvlBillions: 0.28,
    withdrawalSpeed: 'Instant',
    contractUrl: 'https://tonstakers.com',
    description: 'Open-source liquid staking protocol on TON. Direct peer-to-contract tsTON minting.',
    riskNote: 'Reference historical APY — verify live rate on tonstakers.com.',
  },
  {
    id: 'bemo',
    name: 'Bemo Finance',
    tokenSymbol: 'stTON',
    depositAsset: 'TON',
    chain: 'TON',
    category: 'Liquid Staking',
    historicalApy: 4.4,
    tvlBillions: 0.09,
    withdrawalSpeed: 'Instant',
    contractUrl: 'https://bemo.finance',
    description: 'Non-custodial TON liquid staking protocol issuing stTON composable across TON DeFi.',
    riskNote: 'Reference historical APY — verify live rate on bemo.finance.',
  },
  {
    id: 'hipo',
    name: 'Hipo Finance',
    tokenSymbol: 'hTON',
    depositAsset: 'TON',
    chain: 'TON',
    category: 'Liquid Staking',
    historicalApy: 4.5,
    tvlBillions: 0.04,
    withdrawalSpeed: '1-3 Days',
    contractUrl: 'https://hipo.finance',
    description: 'Decentralized open-source TON staking protocol.',
    riskNote: 'Reference historical APY — variable based on TON staking ratio.',
  },
  {
    id: 'stonfi-dedust-lp',
    name: 'STON.fi & DeDust LP Vaults',
    tokenSymbol: 'TON/USDT LP',
    depositAsset: 'USDT',
    chain: 'TON',
    category: 'LP Vault',
    historicalApy: 15.8,
    tvlBillions: 0.19,
    withdrawalSpeed: 'Instant',
    contractUrl: 'https://app.ston.fi/pools',
    description: 'DEX liquidity pools earning swap fees from TON/USDT pairs.',
    riskNote: 'Subject to impermanent loss and variable volume.',
  },
  {
    id: 'ethena',
    name: 'Ethena',
    tokenSymbol: 'sUSDe',
    depositAsset: 'USDT',
    chain: 'ETHEREUM',
    category: 'Stablecoin Yield',
    historicalApy: 11.8,
    tvlBillions: 5.4,
    withdrawalSpeed: '1-3 Days',
    contractUrl: 'https://ethena.fi',
    description: 'Staked delta-neutral synthetic dollar protocol.',
    riskNote: 'Variable funding rate yield — verify live rate on ethena.fi.',
  },
  {
    id: 'sky-maker',
    name: 'Sky / MakerDAO',
    tokenSymbol: 'sUSDS',
    depositAsset: 'USDC',
    chain: 'ETHEREUM',
    category: 'Stablecoin Yield',
    historicalApy: 6.5,
    tvlBillions: 6.8,
    withdrawalSpeed: 'Instant',
    contractUrl: 'https://sky.money',
    description: 'Decentralized Sky Savings Rate (SSR) backed by on-chain reserves.',
    riskNote: 'Rate governed by Sky DAO smart contracts.',
  },
  {
    id: 'morpho-blue',
    name: 'Morpho Blue Vaults',
    tokenSymbol: 'mUSDC',
    depositAsset: 'USDC',
    chain: 'BASE',
    category: 'Lending',
    historicalApy: 7.4,
    tvlBillions: 3.1,
    withdrawalSpeed: 'Instant',
    contractUrl: 'https://app.morpho.org',
    description: 'Immutable isolated lending markets & curated vaults on Base and Ethereum.',
    riskNote: 'Variable lending utilization rate.',
  },
  {
    id: 'aave-v3',
    name: 'Aave v3',
    tokenSymbol: 'aUSDC',
    depositAsset: 'USDC',
    chain: 'BASE',
    category: 'Lending',
    historicalApy: 5.8,
    tvlBillions: 19.2,
    withdrawalSpeed: 'Instant',
    contractUrl: 'https://app.aave.com',
    description: 'Decentralized liquidity market across Base, Arbitrum, and Ethereum.',
    riskNote: 'Variable supply APY — verify live rate on app.aave.com.',
  },
  {
    id: 'compound-v3',
    name: 'Compound v3',
    tokenSymbol: 'cUSDCv3',
    depositAsset: 'USDC',
    chain: 'ARBITRUM',
    category: 'Lending',
    historicalApy: 5.4,
    tvlBillions: 2.7,
    withdrawalSpeed: 'Instant',
    contractUrl: 'https://app.compound.finance',
    description: 'Algorithmic money market protocol on Arbitrum & Base.',
    riskNote: 'Algorithmic variable supply rate.',
  },
  {
    id: 'pendle',
    name: 'Pendle Finance PT Vaults',
    tokenSymbol: 'PT-sUSDe',
    depositAsset: 'USDT',
    chain: 'ARBITRUM',
    category: 'Fixed Yield',
    historicalApy: 9.2,
    tvlBillions: 4.3,
    withdrawalSpeed: 'At Maturity',
    contractUrl: 'https://app.pendle.finance',
    description: 'Principal Token (PT) fixed-rate yield vaults held to maturity.',
    riskNote: 'Early exit subject to AMM price.',
  },
  {
    id: 'lido-rocketpool',
    name: 'Lido & Rocket Pool',
    tokenSymbol: 'wstETH',
    depositAsset: 'ETH',
    chain: 'ETHEREUM',
    category: 'Liquid Staking',
    historicalApy: 3.3,
    tvlBillions: 31.5,
    withdrawalSpeed: 'Instant',
    contractUrl: 'https://lido.fi',
    description: 'Decentralized Ethereum Proof-of-Stake liquid staking.',
    riskNote: 'Reference historical Ethereum staking rate.',
  },
];

export const VERIFIED_ECOSYSTEM_DAPPS = [
  { name: 'Fragment', category: 'Telegram Stars & Usernames', chain: 'TON', url: 'https://fragment.com', badge: 'Official TON' },
  { name: 'Getgems', category: 'NFT & Telegram Gifts', chain: 'TON', url: 'https://getgems.io', badge: 'Ecosystem' },
  { name: 'STON.fi', category: 'Decentralized Exchange', chain: 'TON', url: 'https://app.ston.fi', badge: 'TON DEX' },
  { name: 'DeDust', category: 'AMM & Liquidity Vaults', chain: 'TON', url: 'https://dedust.io', badge: 'TON DEX' },
  { name: 'TON DNS', category: '.ton Web3 Domains', chain: 'TON', url: 'https://dns.ton.org', badge: 'Official TON' },
  { name: 'Uniswap', category: 'EVM DEX Protocol', chain: 'EVM', url: 'https://app.uniswap.org', badge: 'EVM DEX' },
  { name: 'Aave v3', category: 'DeFi Lending Protocol', chain: 'EVM', url: 'https://app.aave.com', badge: 'EVM DeFi' },
  { name: 'Lido', category: 'ETH Liquid Staking', chain: 'EVM', url: 'https://lido.fi', badge: 'ETH Staking' },
  { name: 'Tonstakers', category: 'TON Liquid Staking', chain: 'TON', url: 'https://tonstakers.com', badge: 'TON Staking' },
];

export function formatTvl(billions: number): string {
  if (billions >= 1) return `$${billions.toFixed(1)}B`;
  return `$${Math.round(billions * 1000)}M`;
}

export interface OhlcPoint {
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
}

export function generateAnchoredOhlc(currentPrice: number, change24h: number, timeframe: string): OhlcPoint[] {
  const safePrice = currentPrice > 0 ? currentPrice : 1;
  const count = 28;
  const volMap: Record<string, number> = {
    '24H': 0.015,
    '1W': 0.035,
    '1M': 0.06,
    '3M': 0.09,
    '6M': 0.13,
    '1Y': 0.18,
  };
  const vol = volMap[timeframe] ?? 0.03;
  const points: OhlcPoint[] = [];
  let seed = Math.round(safePrice * 1000) + timeframe.charCodeAt(0) * 97;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const closes: number[] = new Array(count);
  closes[count - 1] = safePrice;
  const driftPerStep = (change24h / 100) / count;
  for (let i = count - 2; i >= 0; i--) {
    const stepMove = (rand() - 0.5) * vol + driftPerStep;
    closes[i] = Math.max(safePrice * 0.2, closes[i + 1] / (1 + stepMove));
  }

  for (let i = 0; i < count; i++) {
    const open = i === 0 ? closes[0] * (1 - (rand() - 0.5) * vol * 0.4) : closes[i - 1];
    const close = closes[i];
    const wickUp = Math.max(open, close) * (1 + rand() * vol * 0.45);
    const wickDown = Math.min(open, close) * (1 - rand() * vol * 0.45);
    points.push({ label: `${i + 1}`, open, high: wickUp, low: wickDown, close });
  }
  return points;
}
