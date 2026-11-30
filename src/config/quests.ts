/**
 * Quest catalogue. New quests are added here over time (for example one per week) and appear after
 * their `availableFrom` date without any other code change. Titles and descriptions live in the
 * i18n dictionaries under quest.<id>.t and quest.<id>.d.
 *
 * Sizing: rewards are in $CRU preview credit and are scaled to the tier thresholds in brand.ts
 * (Silver 10,000 reachable by quests, Gold 100,000 only with many referrals).
 */
export interface QuestDef {
  id: string;
  rewardCru: number;
  repeatable24h?: boolean;
  /** ISO date; the quest is hidden before it. */
  availableFrom?: string;
  icon: 'invite' | 'home' | 'daily' | 'swap' | 'earn' | 'gift' | 'backup' | 'send';
}

export const QUEST_CATALOG: QuestDef[] = [
  { id: 'invite-friend', rewardCru: 1000, icon: 'invite' },
  { id: 'home-screen', rewardCru: 500, icon: 'home' },
  { id: 'daily-checkin', rewardCru: 100, repeatable24h: true, icon: 'daily' },
  { id: 'first-swap', rewardCru: 1500, icon: 'swap' },
  { id: 'first-earn', rewardCru: 2000, icon: 'earn' },
  { id: 'gift-split', rewardCru: 500, icon: 'gift' },
  { id: 'backup-keyfile', rewardCru: 500, icon: 'backup', availableFrom: '2026-12-01' },
  { id: 'first-send', rewardCru: 800, icon: 'send', availableFrom: '2026-12-01' },
];

export function isQuestAvailable(q: QuestDef, now = Date.now()): boolean {
  return !q.availableFrom || now >= Date.parse(q.availableFrom);
}
