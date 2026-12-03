/**
 * CRUOTO WALLET ($CRU) — CENTRALIZED BRAND, TOKENOMICS & FOUNDER FEE-RECIPIENT CONFIG
 *
 * Production Safety (P0-3):
 * - Reads real mainnet addresses from Vite environment variables (VITE_FEE_RECIPIENT_TON,
 *   VITE_FEE_RECIPIENT_EVM, VITE_CRU_JETTON_MASTER) or explicit founder configuration below.
 * - NEVER defaults to burn/zero addresses for fee collection: when unconfigured (null),
 *   on-chain routing fees default safely to 0 bps so funds can NEVER be accidentally burned.
 */

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

const BURN_OR_ZERO_ADDRESSES = new Set([
  'UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ',
  'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c',
  '0x000000000000000000000000000000000000dEaD',
  '0x0000000000000000000000000000000000000000',
]);

function sanitizeAddress(val: string | undefined): string | null {
  if (!val || !val.trim()) return null;
  if (BURN_OR_ZERO_ADDRESSES.has(val.trim())) return null;
  return val.trim();
}

const FEE_RECIPIENT_TON = sanitizeAddress(env.VITE_FEE_RECIPIENT_TON);
const DEV_EVM_RPC =
  env.DEV === 'true' || (env as unknown as { DEV?: boolean }).DEV === true
    ? (env.VITE_DEV_EVM_RPC ?? '').trim() || null
    : null;
const FEE_RECIPIENT_EVM = sanitizeAddress(env.VITE_FEE_RECIPIENT_EVM);
const CRU_JETTON_MASTER = sanitizeAddress(env.VITE_CRU_JETTON_MASTER);

/**
 * Publisher details used to fill the legal documents. Leave the env variables empty until a
 * lawyer has confirmed them; the documents then show clear [to be completed] markers.
 * Set VITE_LEGAL_REVIEWED=true only after a qualified lawyer has reviewed the texts.
 */
const LEGAL = {
  publisher: (env.VITE_LEGAL_PUBLISHER ?? '').trim() || null,
  contact: (env.VITE_LEGAL_CONTACT ?? '').trim() || null,
  country: (env.VITE_LEGAL_COUNTRY ?? '').trim() || null,
  reviewed: env.VITE_LEGAL_REVIEWED === 'true',
};

export const BRAND_CONFIG = {
  APP_NAME: 'Cruoto Wallet',
  APP_VERSION: typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.1.0',
  TOKEN_SYMBOL: 'CRU',
  TOKEN_NAME: 'Cruoto Loyalty Utility Token',
  TOKEN_TOTAL_SUPPLY: 100_000_000,
  TOKEN_FAIR_LAUNCH_POOL_PCT: 80,
  TOKEN_QUEST_FAUCET_PCT: 20,

  // Null when not yet configured — prevents any risk of burning fees to zero/dEaD addresses
  FEE_RECIPIENT_TON,
  FEE_RECIPIENT_EVM,
  CRU_JETTON_MASTER,
  IS_CRU_DEPLOYED: Boolean(CRU_JETTON_MASTER),
  IS_FEE_CONFIGURED: Boolean(FEE_RECIPIENT_TON && FEE_RECIPIENT_EVM),

  LEGAL,

  GITHUB_REPO_URL: env.VITE_GITHUB_REPO_URL || 'https://github.com/egor-drozdov/cruoto-wallet',
  TELEGRAM_BOT_USERNAME: env.VITE_TELEGRAM_BOT_USERNAME || 'cruotwalletbot',
  // When true the app only runs inside Telegram; a browser sees an "Open in Telegram" page instead.
  TELEGRAM_ONLY: env.VITE_TELEGRAM_ONLY === 'true',

  // Fee Tiers (Software Interface Routing Fees collected directly on-chain via DEX referrer parameter).
  // Thresholds are sized for a 100,000,000 supply with a very small launch liquidity pool:
  // Silver is reachable through quests and referrals, Gold in theory, Platinum needs a real position.
  // Change the numbers here only; every screen reads them from this table.
  FEE_TIERS: {
    STARTER: {
      id: 'STARTER' as const,
      label: 'Starter',
      minCru: 0,
      swapFeeBps: 50,
      swapFeePct: 0.5,
      multiSenderFeeBps: 30,
      multiSenderFeePct: 0.3,
      vip: false,
    },
    SILVER: {
      id: 'SILVER' as const,
      label: 'Silver',
      minCru: 10_000,
      swapFeeBps: 35,
      swapFeePct: 0.35,
      multiSenderFeeBps: 20,
      multiSenderFeePct: 0.2,
      vip: false,
    },
    GOLD: {
      id: 'GOLD' as const,
      label: 'Gold',
      minCru: 100_000,
      swapFeeBps: 20,
      swapFeePct: 0.2,
      multiSenderFeeBps: 10,
      multiSenderFeePct: 0.1,
      vip: true,
    },
    PLATINUM: {
      id: 'PLATINUM' as const,
      label: 'Platinum',
      minCru: 1_000_000,
      swapFeeBps: 10,
      swapFeePct: 0.1,
      multiSenderFeeBps: 0,
      multiSenderFeePct: 0.0,
      vip: true,
    },
  },

  // Preview staking: locking $CRU multiplies its weight when the tier is calculated. No yield is paid.
  STAKING_LOCKS: [
    { days: 30, multiplier: 1.1 },
    { days: 90, multiplier: 1.25 },
    { days: 180, multiplier: 1.5 },
  ],
  /** $CRU credited as "unlocked" per 1 USD of swap volume (preview rule). */
  UNLOCK_CRU_PER_USD_VOLUME: 20,

  // Keyless Public Multi-Node Auto-Failover RPC Pools (Browser CORS-compatible endpoints first)
  RPC_POOLS: {
    TON: [
      'https://tonapi.io/v2',
      'https://toncenter.com/api/v2/jsonRPC',
      'https://mainnet.tonhubapi.com/jsonRPC',
    ],
    // In local development only, VITE_DEV_EVM_RPC can point Ethereum at a local test chain (for example
    // ganache on 127.0.0.1:8545) so real signing and sending can be tested without real money.
    ETHEREUM: DEV_EVM_RPC
      ? [DEV_EVM_RPC]
      : ['https://ethereum-rpc.publicnode.com', 'https://1rpc.io/eth', 'https://eth.llamarpc.com'],
    BASE: [
      'https://mainnet.base.org',
      'https://base-rpc.publicnode.com',
      'https://1rpc.io/base',
    ],
    ARBITRUM: [
      'https://arb1.arbitrum.io/rpc',
      'https://arbitrum-one-rpc.publicnode.com',
      'https://1rpc.io/arb',
    ],
    BNB: [
      'https://bsc-rpc.publicnode.com',
      'https://bsc-dataseed.bnbchain.org',
      'https://1rpc.io/bnb',
    ],
    POLYGON: [
      'https://polygon-bor-rpc.publicnode.com',
      'https://polygon-rpc.com',
      'https://1rpc.io/matic',
    ],
    // REST endpoints (not JSON-RPC): Tron full node HTTP API and Bitcoin explorer APIs.
    // TronGrid first (has the TRC-20 list); PublicNode is the key-free fallback when TronGrid answers 429.
    TRON: ['https://api.trongrid.io', 'https://tron-rpc.publicnode.com'],
    BITCOIN: ['https://mempool.space/api', 'https://blockstream.info/api'],
  },

  /**
   * Beta flags. Features that sign and broadcast on networks the team could not test with real funds
   * stay OFF by default; a user can switch them on in Settings after reading the warning.
   */
  BETA_DEFAULTS: {
    TRON_BITCOIN_SEND: false,
    TOKEN_TRANSFERS: false,
    LIVE_TON_SWAPS: false,
    TON_CHECKS: false,
  },

  RESTRICTED_JURISDICTIONS: ['KP', 'IR', 'SY', 'CU'],
} as const;

export const ALL_RPC_ENDPOINTS: readonly string[] = [
  ...BRAND_CONFIG.RPC_POOLS.TON,
  ...BRAND_CONFIG.RPC_POOLS.ETHEREUM,
  ...BRAND_CONFIG.RPC_POOLS.BASE,
  ...BRAND_CONFIG.RPC_POOLS.ARBITRUM,
  ...BRAND_CONFIG.RPC_POOLS.BNB,
  ...BRAND_CONFIG.RPC_POOLS.POLYGON,
  ...BRAND_CONFIG.RPC_POOLS.TRON,
  ...BRAND_CONFIG.RPC_POOLS.BITCOIN,
];

export type FeeTierId = keyof typeof BRAND_CONFIG.FEE_TIERS;
export type BetaFlags = { [K in keyof typeof BRAND_CONFIG.BETA_DEFAULTS]: boolean };
