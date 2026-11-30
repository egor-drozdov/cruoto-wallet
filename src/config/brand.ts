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
const FEE_RECIPIENT_EVM = sanitizeAddress(env.VITE_FEE_RECIPIENT_EVM);
const CRU_JETTON_MASTER = sanitizeAddress(env.VITE_CRU_JETTON_MASTER);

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

  GITHUB_REPO_URL: env.VITE_GITHUB_REPO_URL || 'https://github.com/egor-drozdov/cruoto-wallet',
  TELEGRAM_BOT_USERNAME: env.VITE_TELEGRAM_BOT_USERNAME || 'CruotoWalletBot',

  // Fee Tiers (Software Interface Routing Fees collected directly on-chain via DEX referrer parameter)
  FEE_TIERS: {
    STARTER: {
      id: 'STARTER' as const,
      label: 'Starter',
      minCru: 0,
      minUsdFallback: 0,
      swapFeeBps: 50,
      swapFeePct: 0.5,
      multiSenderFeeBps: 30,
      multiSenderFeePct: 0.3,
      perks: ['Standard Dark / Light / Auto Themes', 'Direct DEX & Cross-Chain Routing', 'Gasless W5 USDT Support'],
    },
    SILVER: {
      id: 'SILVER' as const,
      label: 'Silver',
      minCru: 500,
      minUsdFallback: 25,
      swapFeeBps: 25,
      swapFeePct: 0.25,
      multiSenderFeeBps: 15,
      multiSenderFeePct: 0.15,
      perks: ['50% Software Interface Fee Discount', '50% Off Multi-Sender Batch Tool', 'Silver Loyalty Badge'],
    },
    VIP_GOLD: {
      id: 'VIP_GOLD' as const,
      label: 'VIP Gold',
      minCru: 2000,
      minUsdFallback: 100,
      swapFeeBps: 0,
      swapFeePct: 0.0,
      multiSenderFeeBps: 0,
      multiSenderFeePct: 0.0,
      perks: [
        '0.00% Swap Software Interface Fee',
        '0.00% Free Multi-Sender (Up to 100 Addresses)',
        'VIP Royal Gold & Cyber Neon Themes',
        'Web Audio Coin-Clink Sound Effects & Animated Gold Border',
      ],
    },
  },

  // Keyless Public Multi-Node Auto-Failover RPC Pools (Browser CORS-compatible endpoints first)
  RPC_POOLS: {
    TON: [
      'https://tonapi.io/v2',
      'https://toncenter.com/api/v2/jsonRPC',
      'https://mainnet.tonhubapi.com/jsonRPC',
    ],
    ETHEREUM: [
      'https://ethereum-rpc.publicnode.com',
      'https://1rpc.io/eth',
      'https://eth.llamarpc.com',
    ],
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
    TRON: ['https://api.trongrid.io'],
    BITCOIN: ['https://mempool.space/api', 'https://blockstream.info/api'],
  },

  /**
   * Beta flags. Features that sign and broadcast on networks the team could not test with real funds
   * stay OFF by default; a user can switch them on in Settings after reading the warning.
   */
  BETA_DEFAULTS: {
    TRON_BITCOIN_SEND: false,
    TOKEN_TRANSFERS: false,
    LIVE_SWAPS: false,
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
