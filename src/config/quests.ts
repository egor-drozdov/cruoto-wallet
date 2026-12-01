/**
 * Quest catalogue. Each quest has a schedule (see src/services/questSchedule.ts):
 *  - unlockDay: opens N days after the first launch on this device, so nobody finishes everything in a day;
 *  - period: once, daily, weekly (one claim per ISO week) or season (one claim, closes at seasonEnd);
 *  - weeklySet: weekly quests rotate: they are open only in ISO weeks where week % 4 === weeklySet.
 * All rewards are $CRU points (local preview until the rewards server and the bot launch). Rewards are tied
 * to TON only. Promo quests are reviewed manually in the bot, they are never credited automatically.
 */
import { t as tr, L } from '../i18n';
import type { QuestPeriod, ScheduleDef } from '../services/questSchedule';

export type QuestCategory = 'learn' | 'security' | 'wallet' | 'social' | 'promo';
export type QuestIcon =
  | 'invite' | 'home' | 'daily' | 'swap' | 'earn' | 'gift' | 'backup' | 'send'
  | 'learn' | 'shield' | 'ton' | 'social' | 'video' | 'star';

export interface QuestDef extends ScheduleDef {
  id: string;
  rewardCru: number;
  category: QuestCategory;
  period: QuestPeriod;
  icon: QuestIcon;
  title: () => string;
  desc: () => string;
  /** Kept for old stored data / context compatibility. */
  repeatable24h?: boolean;
}

/** Views to reward for a promo video (reviewed manually in the bot). */
export const PROMO_TIERS = [
  { views: 1_000, rewardCru: 500 },
  { views: 10_000, rewardCru: 3_000 },
  { views: 100_000, rewardCru: 20_000 },
] as const;

export const PROMO_PLATFORMS = [
  { id: 'promo-tiktok', name: 'TikTok' },
  { id: 'promo-shorts', name: 'YouTube Shorts' },
  { id: 'promo-reels', name: 'Instagram Reels' },
] as const;

export const SEASON_ONE_END = '2027-03-31';

export const QUEST_CATALOG: QuestDef[] = [
  // ---- daily ----
  { id: 'daily-checkin', rewardCru: 100, category: 'wallet', period: 'daily', kind: 'claim', icon: 'daily', repeatable24h: true,
    title: () => tr('quest.daily-checkin.t'), desc: () => tr('quest.daily-checkin.d') },
  { id: 'daily-tip', rewardCru: 50, category: 'learn', period: 'daily', kind: 'read', icon: 'learn', unlockDay: 1,
    title: () => L('Tip of the day'), desc: () => L('Never type your recovery phrase anywhere except the wallet restore screen. No support agent will ever ask for it.') },

  // ---- learning (read the card, the button unlocks after a few seconds) ----
  { id: 'learn-seed', rewardCru: 150, category: 'learn', period: 'once', kind: 'read', icon: 'learn',
    title: () => L('Guide: your recovery phrase'), desc: () => L('Your 12 or 24 words are the wallet itself. Whoever has them controls your funds. Keep them offline, on paper, and never share them.') },
  { id: 'learn-selfcustody', rewardCru: 150, category: 'learn', period: 'once', kind: 'read', icon: 'learn',
    title: () => L('Guide: what self-custody means'), desc: () => L('Cruoto never holds your keys. That means nobody can freeze your wallet, and nobody can recover it for you either.') },
  { id: 'learn-fees', rewardCru: 150, category: 'learn', period: 'once', kind: 'read', icon: 'learn', unlockDay: 1,
    title: () => L('Guide: network fee vs interface fee'), desc: () => L('The network fee goes to validators. The interface fee is what this app adds on swaps, and it gets smaller with higher tiers.') },
  { id: 'learn-phishing', rewardCru: 200, category: 'learn', period: 'once', kind: 'read', icon: 'shield', unlockDay: 2,
    title: () => L('Guide: spot a fake airdrop'), desc: () => L('Real projects never ask for your phrase or a signature on an unknown site. If a link promises free coins, close it.') },
  { id: 'learn-jettons', rewardCru: 150, category: 'learn', period: 'once', kind: 'read', icon: 'ton', unlockDay: 3,
    title: () => L('Guide: what is a jetton'), desc: () => L('A jetton is a token on TON, like USDT on TON. Each one has its own contract, so always check the name and the address.') },
  { id: 'learn-memo', rewardCru: 150, category: 'learn', period: 'once', kind: 'read', icon: 'ton', unlockDay: 5,
    title: () => L('Guide: comments and memos'), desc: () => L('Some services need a comment or memo with your deposit. Without it the funds may be hard to credit. Always copy it exactly.') },
  { id: 'learn-tiers', rewardCru: 200, category: 'learn', period: 'once', kind: 'read', icon: 'star', unlockDay: 7,
    title: () => L('Guide: how tiers work'), desc: () => L('Your tier depends on your $CRU weight. Higher tiers pay a smaller interface fee. Staking raises the weight, it pays no yield.') },
  { id: 'learn-gifts', rewardCru: 150, category: 'learn', period: 'once', kind: 'read', icon: 'gift', unlockDay: 10,
    title: () => L('Guide: Telegram gifts and usernames'), desc: () => L('Gifts and usernames are NFTs on TON. You can see and move them from your own wallet, no custodian needed.') },
  { id: 'learn-gasless', rewardCru: 200, category: 'learn', period: 'once', kind: 'read', icon: 'ton', unlockDay: 14,
    title: () => L('Guide: W5 wallet and gas'), desc: () => L('Your TON wallet uses the W5 contract. It supports extensions and, where a relayer is available, paying fees in a token.') },

  // ---- security ----
  { id: 'backup-keyfile', rewardCru: 500, category: 'security', period: 'once', kind: 'claim', icon: 'backup', availableFrom: '2026-12-01',
    title: () => tr('quest.backup-keyfile.t'), desc: () => tr('quest.backup-keyfile.d') },
  { id: 'sec-phrase-paper', rewardCru: 400, category: 'security', period: 'once', kind: 'claim', icon: 'shield', unlockDay: 1,
    title: () => L('Write your phrase on paper'), desc: () => L('Copy the recovery phrase on paper and store it somewhere safe. A screenshot does not count.') },
  { id: 'sec-strong-pin', rewardCru: 400, category: 'security', period: 'once', kind: 'claim', icon: 'shield', unlockDay: 2,
    title: () => L('Strengthen your PIN'), desc: () => L('Switch to a password or a longer PIN in Settings. Longer means harder to guess.') },
  { id: 'sec-autolock', rewardCru: 250, category: 'security', period: 'once', kind: 'claim', icon: 'shield', unlockDay: 4,
    title: () => L('Check the auto-lock'), desc: () => L('Open Settings and make sure the wallet locks itself when you leave.') },
  { id: 'sec-restore-test', rewardCru: 600, category: 'security', period: 'once', kind: 'claim', icon: 'backup', unlockDay: 8,
    title: () => L('Backup check'), desc: () => L('Make sure you can restore: read your paper phrase back and confirm the first and last word match.') },

  // ---- wallet use, TON only ----
  { id: 'home-screen', rewardCru: 500, category: 'wallet', period: 'once', kind: 'claim', icon: 'home',
    title: () => tr('quest.home-screen.t'), desc: () => tr('quest.home-screen.d') },
  { id: 'first-send', rewardCru: 800, category: 'wallet', period: 'once', kind: 'claim', icon: 'send', availableFrom: '2026-12-01', unlockDay: 1,
    title: () => tr('quest.first-send.t'), desc: () => tr('quest.first-send.d') },
  { id: 'ton-receive', rewardCru: 200, category: 'wallet', period: 'once', kind: 'claim', icon: 'ton', unlockDay: 3,
    title: () => L('Copy your TON address'), desc: () => L('Open Receive and copy your TON address once.') },
  { id: 'wallet-contact', rewardCru: 200, category: 'wallet', period: 'once', kind: 'claim', icon: 'invite', unlockDay: 4,
    title: () => L('Save a contact'), desc: () => L('Add one address to your address book.') },
  { id: 'first-swap', rewardCru: 1500, category: 'wallet', period: 'once', kind: 'claim', icon: 'swap', unlockDay: 6,
    title: () => tr('quest.first-swap.t'), desc: () => tr('quest.first-swap.d') },
  { id: 'ton-jetton', rewardCru: 300, category: 'wallet', period: 'once', kind: 'claim', icon: 'ton', unlockDay: 9,
    title: () => L('Hold a TON token'), desc: () => L('Receive any jetton on TON, for example USDT, into your wallet.') },
  { id: 'gift-split', rewardCru: 500, category: 'wallet', period: 'once', kind: 'claim', icon: 'gift', unlockDay: 12,
    title: () => tr('quest.gift-split.t'), desc: () => tr('quest.gift-split.d') },
  { id: 'first-earn', rewardCru: 2000, category: 'wallet', period: 'once', kind: 'claim', icon: 'earn', unlockDay: 16,
    title: () => tr('quest.first-earn.t'), desc: () => tr('quest.first-earn.d') },

  // ---- weekly, rotating by ISO week (4 sets) ----
  { id: 'weekly-send', rewardCru: 250, category: 'wallet', period: 'weekly', weeklySet: 0, kind: 'claim', icon: 'send', unlockDay: 7,
    title: () => L('Weekly: send some TON'), desc: () => L('Make one TON transfer this week.') },
  { id: 'weekly-swap', rewardCru: 300, category: 'wallet', period: 'weekly', weeklySet: 1, kind: 'claim', icon: 'swap', unlockDay: 7,
    title: () => L('Weekly: a TON swap'), desc: () => L('Preview or make one swap between TON assets this week.') },
  { id: 'weekly-digest', rewardCru: 200, category: 'learn', period: 'weekly', weeklySet: 2, kind: 'read', icon: 'learn', unlockDay: 7,
    title: () => L('Weekly: safety digest'), desc: () => L('Check every site address twice, and never approve a request you did not start yourself.') },
  { id: 'weekly-review', rewardCru: 200, category: 'wallet', period: 'weekly', weeklySet: 3, kind: 'claim', icon: 'earn', unlockDay: 7,
    title: () => L('Weekly: review your activity'), desc: () => L('Open Recent Activity and check that every transfer is yours.') },
  { id: 'weekly-share', rewardCru: 300, category: 'social', period: 'weekly', kind: 'claim', icon: 'invite', unlockDay: 7,
    title: () => L('Weekly: share your invitation'), desc: () => L('Send your invitation card to one friend.') },

  // ---- season 1 ----
  { id: 'season-streak7', rewardCru: 1000, category: 'wallet', period: 'season', needsStreak: 7, seasonEnd: SEASON_ONE_END, kind: 'claim', icon: 'star', unlockDay: 7,
    title: () => L('Season: 7-day streak'), desc: () => L('Check in seven days in a row.') },
  { id: 'season-streak30', rewardCru: 5000, category: 'wallet', period: 'season', needsStreak: 30, seasonEnd: SEASON_ONE_END, kind: 'claim', icon: 'star', unlockDay: 30,
    title: () => L('Season: 30-day streak'), desc: () => L('Check in thirty days in a row.') },
  { id: 'season-scholar', rewardCru: 1500, category: 'learn', period: 'season', seasonEnd: SEASON_ONE_END, kind: 'claim', icon: 'learn', unlockDay: 21,
    title: () => L('Season: finish all guides'), desc: () => L('Complete every guide in the learning list.') },

  // ---- social ----
  { id: 'invite-friend', rewardCru: 1000, category: 'social', period: 'once', kind: 'claim', icon: 'invite',
    title: () => tr('quest.invite-friend.t'), desc: () => tr('quest.invite-friend.d') },
  { id: 'social-channel', rewardCru: 200, category: 'social', period: 'once', kind: 'claim', icon: 'social',
    title: () => L('Join the community channel'), desc: () => L('Follow the official channel for news. Checked by the bot after launch.') },
  { id: 'social-card', rewardCru: 200, category: 'social', period: 'once', kind: 'claim', icon: 'invite', unlockDay: 2,
    title: () => L('Share your invitation card'), desc: () => L('Create your invitation card in the Invite tab and share it once.') },
  { id: 'social-feedback', rewardCru: 300, category: 'social', period: 'once', kind: 'claim', icon: 'social', unlockDay: 14,
    title: () => L('Send feedback'), desc: () => L('Tell us in the bot what you would improve. Checked by the bot after launch.') },

  // ---- promo videos, reviewed manually in the bot ----
  { id: 'promo-tiktok', rewardCru: 0, category: 'promo', period: 'once', kind: 'promo', icon: 'video', unlockDay: 3,
    title: () => L('Post a TikTok about Cruoto'), desc: () => L('Make a short video about the wallet and submit the link.') },
  { id: 'promo-shorts', rewardCru: 0, category: 'promo', period: 'once', kind: 'promo', icon: 'video', unlockDay: 3,
    title: () => L('Post a YouTube Short'), desc: () => L('Make a short video about the wallet and submit the link.') },
  { id: 'promo-reels', rewardCru: 0, category: 'promo', period: 'once', kind: 'promo', icon: 'video', unlockDay: 3,
    title: () => L('Post an Instagram Reel'), desc: () => L('Make a short video about the wallet and submit the link.') },
];

export const QUEST_BY_ID: Record<string, QuestDef> = Object.fromEntries(QUEST_CATALOG.map((q) => [q.id, q]));

/** Kept for compatibility: absolute date gate only. */
export function isQuestAvailable(q: QuestDef, now = Date.now()): boolean {
  return !q.availableFrom || now >= Date.parse(q.availableFrom);
}
