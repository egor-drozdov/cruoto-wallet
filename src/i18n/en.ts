export const en = {
  // Navigation
  'nav.wallet': 'Wallet',
  'nav.swap': 'Swap',
  'nav.earn': 'Earn',
  'nav.bonuses': 'Bonuses',

  // Header & Shell
  'header.brand': 'Cruoto',
  'header.exploreMode': 'Explore Mode',
  'header.accountsControls': 'Accounts & Controls',
  'header.appearance': 'Appearance',
  'header.hdAccounts': 'HD Accounts (TON W5 + EVM)',
  'header.createOrImport': 'Create or Import Wallet',
  'header.lockLocalVault': 'Lock Local Vault',
  'desktop.bestInTelegram': 'Best experience in Telegram',
  'desktop.openInTelegram': 'Open in Telegram',
  'sw.newVersion': 'New version available',
  'sw.reload': 'Reload',

  // Wallet Tab
  'wallet.market': 'Market',
  'wallet.exploreHeadline1': 'Look around.',
  'wallet.exploreHeadline2': 'No account needed.',
  'wallet.ctaTitle': 'Create or import a wallet in 10 seconds',
  'wallet.ctaRewardPreLaunch': '+50 $CRU quest reward · credited after token launch',
  'wallet.ctaRewardLive': '+50 $CRU quest reward',
  'wallet.getStarted': 'Get started',
  'wallet.totalBalance': 'Total Balance',
  'wallet.pricesStale': 'Prices stale · last known',
  'wallet.networkUnavailable': 'Network unavailable · last known',
  'wallet.send': 'Send',
  'wallet.receive': 'Receive',
  'wallet.swap': 'Swap',
  'wallet.tools': 'Tools',
  'wallet.less': 'Less',
  'wallet.tabTokens': 'Tokens',
  'wallet.tabNfts': 'NFTs & Gifts',
  'wallet.tabWhales': 'Whales',
  'wallet.recentActivity': 'Recent Activity',
  'wallet.noActivity': 'No activity yet',
  'wallet.noNfts': 'No NFTs or gifts yet',
  'wallet.noWhales': 'No whales tracked',

  // Swap Tab
  'swap.title': 'Swap',
  'swap.modeInstant': 'Instant',
  'swap.modeBridge': 'Cross-chain',
  'swap.modeLimit': 'Limit',
  'swap.modeDust': 'Dust',
  'swap.youSend': 'You Send',
  'swap.youGet': 'You Get',
  'swap.quoteUnavailable': 'Quote unavailable · Indicative rate',
  'swap.createWalletPrompt': 'Create a wallet to swap',
  'swap.createWalletBtn': 'Create wallet',
  'swap.slippageGuard': 'Slippage Guard (0.5%)',

  // Earn Tab
  'earn.title': 'Earn',
  'earn.disclaimer':
    'APY figures are historical and variable. They are not guaranteed. Protocols are third-party and unaudited by Cruoto.',
  'earn.savingsGoals': 'Smart Savings Goals',
  'earn.newGoal': 'New goal',
  'earn.compareAll': 'Compare All 11',
  'earn.openProtocol': 'Open protocol',
  'earn.thirdPartyWarning': 'Third-party protocol. Cruoto does not manage or audit it.',
  'earn.sourceStatic': 'Source: Static estimate · Updated: Reference metrics',

  // Bonuses Tab
  'bonuses.title': 'Bonuses',
  'bonuses.balanceLabel': '$CRU balance',
  'bonuses.preLaunch': 'Pre-Launch',
  'bonuses.liveToken': 'Live TEP-74',
  'bonuses.calculatorTitle': 'Fee Discount Calculator',
  'bonuses.calculatorDisclaimer':
    'Estimate based on your input volume. Actual savings depend on usage. Not a return on investment.',
  'bonuses.referralTitle': 'Your referral link',
  'bonuses.linkCopied': 'Link copied',
  'bonuses.questsTitle': 'Quests',
  'bonuses.unlockedNotStarted': 'Not started',
  'bonuses.topHolders': 'Top $CRU Holders',
  'bonuses.verifiedEcosystem': 'Verified Ecosystem',

  // Settings Modal
  'settings.title': 'Settings',
  'settings.themeDisplay': 'Theme & Display',
  'settings.clientSideTitle': 'Client-Side Architecture',
  'settings.clientSideSub': 'Zero backend. Keys never leave this device.',
  'settings.offlineBruteForceNote':
    'Security note: anyone who extracts the encrypted vault from localStorage can attempt offline brute-force. A long password (8+ characters) is significantly safer than a short numeric PIN.',
  'settings.strengthenTitle': 'Strengthen Vault PIN / Password',
  'settings.publicRpc': 'Public RPC Pool',
  'settings.exportBackup': 'Export .cruoto',
  'settings.clearAllData': 'Clear all data',
  'settings.clearWarning':
    'This permanently deletes the encrypted wallet from this device. Without your recovery phrase the funds cannot be restored.',
  'settings.typeDelete': 'Type DELETE to confirm',
} as const;

export type TranslationKey = keyof typeof en;
export type TranslationDict = Record<TranslationKey, string>;
