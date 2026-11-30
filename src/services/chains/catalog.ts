import { BRAND_CONFIG } from '../../config/brand';
import type { ChainId, TokenAsset } from '../../types/wallet';

/**
 * Tokens the wallet knows how to show and (when enabled) move. Contract addresses are the
 * official deployments of each token; double-check any change here against the issuer's website.
 */
interface CatalogEntry {
  id: string;
  symbol: string;
  name: string;
  chain: ChainId;
  contract: string; // 'native' for the network coin
  decimals: number;
  cg?: string;
  stable?: boolean;
}

const NATIVE = 'native';

const CATALOG: CatalogEntry[] = [
  // TON
  { id: 'ton-native', symbol: 'TON', name: 'Toncoin', chain: 'TON', contract: 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c', decimals: 9, cg: 'the-open-network' },
  { id: 'usdt-ton', symbol: 'USDT', name: 'Tether USD (TON W5 Gasless)', chain: 'TON', contract: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs', decimals: 6, cg: 'tether', stable: true },
  { id: 'not-ton', symbol: 'NOT', name: 'Notcoin', chain: 'TON', contract: 'EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT', decimals: 9, cg: 'notcoin' },
  // Ethereum
  { id: 'eth-eth', symbol: 'ETH', name: 'Ethereum', chain: 'ETHEREUM', contract: NATIVE, decimals: 18, cg: 'ethereum' },
  { id: 'usdt-eth', symbol: 'USDT', name: 'Tether USD (Ethereum)', chain: 'ETHEREUM', contract: '0xdAC17F958D2ee523a2206206994597C13D831ec7', decimals: 6, cg: 'tether', stable: true },
  { id: 'usdc-eth', symbol: 'USDC', name: 'USD Coin (Ethereum)', chain: 'ETHEREUM', contract: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', decimals: 6, cg: 'usd-coin', stable: true },
  { id: 'dai-eth', symbol: 'DAI', name: 'Dai (Ethereum)', chain: 'ETHEREUM', contract: '0x6B175474E89094C44Da98b954EedeAC495271d0F', decimals: 18, cg: 'dai', stable: true },
  { id: 'btc-wrapped', symbol: 'WBTC', name: 'Wrapped Bitcoin', chain: 'ETHEREUM', contract: '0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599', decimals: 8, cg: 'wrapped-bitcoin' },
  { id: 'link-eth', symbol: 'LINK', name: 'Chainlink', chain: 'ETHEREUM', contract: '0x514910771AF9Ca656af840dff83E8264EcF986CA', decimals: 18, cg: 'chainlink' },
  { id: 'uni-eth', symbol: 'UNI', name: 'Uniswap', chain: 'ETHEREUM', contract: '0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984', decimals: 18, cg: 'uniswap' },
  // Base
  { id: 'eth-base', symbol: 'ETH', name: 'Ethereum (Base)', chain: 'BASE', contract: NATIVE, decimals: 18, cg: 'ethereum' },
  { id: 'usdc-base', symbol: 'USDC', name: 'USD Coin (Base)', chain: 'BASE', contract: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', decimals: 6, cg: 'usd-coin', stable: true },
  // Arbitrum
  { id: 'eth-arb', symbol: 'ETH', name: 'Ethereum (Arbitrum)', chain: 'ARBITRUM', contract: NATIVE, decimals: 18, cg: 'ethereum' },
  { id: 'arb-eth', symbol: 'ARB', name: 'Arbitrum', chain: 'ARBITRUM', contract: '0x912CE59144191C1204E64559FE8253a0e49E6548', decimals: 18, cg: 'arbitrum' },
  { id: 'usdc-arb', symbol: 'USDC', name: 'USD Coin (Arbitrum)', chain: 'ARBITRUM', contract: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', decimals: 6, cg: 'usd-coin', stable: true },
  { id: 'usdt-arb', symbol: 'USDT', name: 'Tether USD (Arbitrum)', chain: 'ARBITRUM', contract: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9', decimals: 6, cg: 'tether', stable: true },
  // BNB Chain (note: USDT and USDC use 18 decimals on BNB Chain)
  { id: 'bnb-bnb', symbol: 'BNB', name: 'BNB', chain: 'BNB', contract: NATIVE, decimals: 18, cg: 'binancecoin' },
  { id: 'usdt-bnb', symbol: 'USDT', name: 'Tether USD (BNB Chain)', chain: 'BNB', contract: '0x55d398326f99059fF775485246999027B3197955', decimals: 18, cg: 'tether', stable: true },
  { id: 'usdc-bnb', symbol: 'USDC', name: 'USD Coin (BNB Chain)', chain: 'BNB', contract: '0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', decimals: 18, cg: 'usd-coin', stable: true },
  // Polygon
  { id: 'pol-polygon', symbol: 'POL', name: 'Polygon', chain: 'POLYGON', contract: NATIVE, decimals: 18, cg: 'polygon-ecosystem-token' },
  { id: 'usdt-polygon', symbol: 'USDT', name: 'Tether USD (Polygon)', chain: 'POLYGON', contract: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', decimals: 6, cg: 'tether', stable: true },
  { id: 'usdc-polygon', symbol: 'USDC', name: 'USD Coin (Polygon)', chain: 'POLYGON', contract: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', decimals: 6, cg: 'usd-coin', stable: true },
  // TRON
  { id: 'trx-tron', symbol: 'TRX', name: 'TRON', chain: 'TRON', contract: NATIVE, decimals: 6, cg: 'tron' },
  { id: 'usdt-tron', symbol: 'USDT', name: 'Tether USD (TRON TRC20)', chain: 'TRON', contract: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', decimals: 6, cg: 'tether', stable: true },
  // Bitcoin
  { id: 'btc-btc', symbol: 'BTC', name: 'Bitcoin', chain: 'BITCOIN', contract: NATIVE, decimals: 8, cg: 'bitcoin' },
];

const LOGO_COLOR: Record<string, string> = {
  TON: '#0098EA', USDT: '#26A17B', USDC: '#2775CA', DAI: '#F5AC37', ETH: '#627EEA', WBTC: '#F7931A',
  LINK: '#2A5ADA', UNI: '#FF007A', ARB: '#28A0F0', BNB: '#F3BA2F', POL: '#8247E5', TRX: '#EB0029',
  BTC: '#F7931A', NOT: '#64748B',
};

const CRU_TOKEN: TokenAsset = {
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
};

function toToken(e: CatalogEntry): TokenAsset {
  return {
    id: e.id,
    symbol: e.symbol,
    name: e.name,
    chain: e.chain,
    contractAddress: e.contract,
    decimals: e.decimals,
    balance: 0,
    priceUsd: e.stable ? 1 : 0,
    change24h: 0,
    verified: true,
    logoColor: LOGO_COLOR[e.symbol] ?? '#64748B',
    coingeckoId: e.cg,
  };
}

/** Order matters: it is the order tokens appear in lists (TON first, then USDT/CRU, then EVM, TRON, Bitcoin). */
export const DEFAULT_TOKENS: TokenAsset[] = (() => {
  const list = CATALOG.map(toToken);
  const cruAt = list.findIndex((t) => t.id === 'usdt-ton') + 1;
  list.splice(cruAt, 0, CRU_TOKEN);
  return list;
})();

/** Tokens always shown in the portfolio even with a zero balance. */
export const PINNED_TOKEN_IDS = new Set(['btc-btc', 'eth-eth', 'usdt-ton', 'cru-ton', 'ton-native']);

/**
 * Brings a stored portfolio up to date with the catalogue: keeps balances and prices for tokens it
 * already has, refreshes static fields (name, contract, decimals) and adds new tokens.
 * Tokens the user imported themselves are kept untouched.
 */
export function mergeWithCatalog(stored: TokenAsset[]): TokenAsset[] {
  const byId = new Map(stored.map((t) => [t.id, t]));
  const merged: TokenAsset[] = DEFAULT_TOKENS.map((fresh) => {
    const old = byId.get(fresh.id);
    if (!old) return fresh;
    byId.delete(fresh.id);
    return {
      ...fresh,
      balance: old.balance,
      priceUsd: old.priceUsd || fresh.priceUsd,
      change24h: old.change24h,
    };
  });
  return [...merged, ...byId.values()];
}

export function tokensOnChain(tokens: TokenAsset[], chain: ChainId): TokenAsset[] {
  return tokens.filter((t) => t.chain === chain);
}
