import { useEffect, useMemo, useState } from 'react';
import { useWallet } from '../../context/WalletContext';
import { QUEST_CATALOG, type QuestDef } from '../../config/quests';
import { getFirstLaunch, getStreak, questStateAt, type QuestStateInfo } from '../../services/questSchedule';

export interface QuestRow {
  def: QuestDef;
  info: QuestStateInfo;
}

/** Quest list with live schedule state (re-evaluated every 30 s). */
export function useQuests(): { rows: QuestRow[]; streak: number; now: number } {
  const { quests } = useWallet();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  return useMemo(() => {
    const firstLaunch = getFirstLaunch(now);
    const streak = getStreak(now);
    const rows = QUEST_CATALOG.map((def) => {
      const item = quests.find((q) => q.id === def.id);
      return { def, info: questStateAt(def, item, { now, firstLaunch, streak }) };
    });
    return { rows, streak, now };
  }, [quests, now]);
}
