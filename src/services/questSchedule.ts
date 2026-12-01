/**
 * Pure scheduling rules for quests (unlock after N days, weekly rotation, daily cooldown, seasons)
 * plus tiny local helpers for first-launch date and the check-in streak.
 */
export const DAY_MS = 86_400_000;

export type QuestPeriod = 'once' | 'daily' | 'weekly' | 'season';

export interface ScheduleDef {
  id: string;
  period: QuestPeriod;
  /** Days after the first launch on this device when the quest unlocks. */
  unlockDay?: number;
  /** ISO date: not available before it (absolute). */
  availableFrom?: string;
  /** Weekly rotation: the quest is open only in ISO weeks where week % 4 === weeklySet. */
  weeklySet?: number;
  /** ISO date: the season quest closes after it. */
  seasonEnd?: string;
  /** Needs a check-in streak of at least this many days. */
  needsStreak?: number;
  kind: 'claim' | 'read' | 'promo';
}

export interface ClaimRecord {
  completed?: boolean;
  lastClaimedAt?: number;
}

export type QuestStatus = 'locked' | 'open' | 'done' | 'cooldown' | 'ended' | 'needsStreak';

export interface QuestStateInfo {
  status: QuestStatus;
  /** When a locked or cooling-down quest becomes available (ms). */
  at?: number;
}

/** Monday 00:00 UTC of the ISO week containing ts. */
export function isoWeekStart(ts: number): number {
  const d = new Date(ts);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day);
}

/** ISO week number (1..53) of the ISO year of ts. */
export function isoWeekNumber(ts: number): number {
  const monday = isoWeekStart(ts);
  const thursday = monday + 3 * DAY_MS;
  const y = new Date(thursday).getUTCFullYear();
  const jan1 = Date.UTC(y, 0, 1);
  return Math.floor((thursday - jan1) / (7 * DAY_MS)) + 1;
}

export function isoWeekKey(ts: number): string {
  const thursday = isoWeekStart(ts) + 3 * DAY_MS;
  return `${new Date(thursday).getUTCFullYear()}-${isoWeekNumber(ts)}`;
}

function nextWeekWithSet(now: number, set: number): number {
  let start = isoWeekStart(now);
  for (let i = 0; i < 6; i++) {
    start += 7 * DAY_MS;
    if (isoWeekNumber(start + DAY_MS) % 4 === set) return start;
  }
  return start;
}

export function questStateAt(
  def: ScheduleDef,
  claim: ClaimRecord | undefined,
  ctx: { now: number; firstLaunch: number; streak?: number }
): QuestStateInfo {
  const { now, firstLaunch } = ctx;
  if (def.availableFrom) {
    const t = Date.parse(def.availableFrom);
    if (now < t) return { status: 'locked', at: t };
  }
  if (def.unlockDay !== undefined) {
    const t = firstLaunch + def.unlockDay * DAY_MS;
    if (now < t) return { status: 'locked', at: t };
  }
  if (def.seasonEnd && now > Date.parse(def.seasonEnd) + DAY_MS) return { status: 'ended' };
  if (def.weeklySet !== undefined && isoWeekNumber(now) % 4 !== def.weeklySet) {
    return { status: 'locked', at: nextWeekWithSet(now, def.weeklySet) };
  }
  const last = claim?.lastClaimedAt;
  if (def.period === 'daily' && last && now - last < DAY_MS) return { status: 'cooldown', at: last + DAY_MS };
  if (def.period === 'weekly' && last && isoWeekKey(last) === isoWeekKey(now)) {
    return { status: 'cooldown', at: isoWeekStart(now) + 7 * DAY_MS };
  }
  if ((def.period === 'once' || def.period === 'season') && claim?.completed) return { status: 'done' };
  if (def.needsStreak && (ctx.streak ?? 0) < def.needsStreak) return { status: 'needsStreak' };
  return { status: 'open' };
}

export function countdownParts(ms: number): { n: number; unit: 'd' | 'h' | 'm' } {
  if (ms >= DAY_MS) return { n: Math.ceil(ms / DAY_MS), unit: 'd' };
  if (ms >= 3_600_000) return { n: Math.ceil(ms / 3_600_000), unit: 'h' };
  return { n: Math.max(1, Math.ceil(ms / 60_000)), unit: 'm' };
}

// ---------- local storage helpers (never throw) ----------
const META_KEY = 'cruoto_quest_meta_v1';

interface Meta {
  firstLaunch: number;
  streak: { lastDay: string; count: number };
}

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function readMeta(now: number): Meta {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (raw) {
      const m = JSON.parse(raw) as Partial<Meta>;
      if (typeof m.firstLaunch === 'number') {
        return { firstLaunch: m.firstLaunch, streak: m.streak ?? { lastDay: '', count: 0 } };
      }
    }
  } catch {
    /* ignore */
  }
  const fresh: Meta = { firstLaunch: now, streak: { lastDay: '', count: 0 } };
  writeMeta(fresh);
  return fresh;
}

function writeMeta(m: Meta): void {
  try {
    localStorage.setItem(META_KEY, JSON.stringify(m));
  } catch {
    /* ignore */
  }
}

export function getFirstLaunch(now = Date.now()): number {
  return readMeta(now).firstLaunch;
}

/** Current check-in streak in days (0 when it was broken). */
export function getStreak(now = Date.now()): number {
  const { streak } = readMeta(now);
  if (streak.lastDay === dayKey(now) || streak.lastDay === dayKey(now - DAY_MS)) return streak.count;
  return 0;
}

/** Pure streak step used by recordQuestClaim. */
export function nextStreak(prev: { lastDay: string; count: number }, now: number): { lastDay: string; count: number } {
  const today = dayKey(now);
  if (prev.lastDay === today) return prev;
  const count = prev.lastDay === dayKey(now - DAY_MS) ? prev.count + 1 : 1;
  return { lastDay: today, count };
}

/** Call after every successful quest claim. */
export function recordQuestClaim(id: string, now = Date.now()): void {
  if (id !== 'daily-checkin') return;
  const m = readMeta(now);
  writeMeta({ ...m, streak: nextStreak(m.streak, now) });
}
