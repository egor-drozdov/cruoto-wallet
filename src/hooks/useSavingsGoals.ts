import { useCallback, useMemo } from 'react';
import { usePersistedState } from './usePersistedState';
import { GOALS_KEY, adjustEarmark, sanitizeGoals, type AdjustResult, type Goal } from '../services/goals';

export type NewGoal = Omit<Goal, 'id' | 'createdAt' | 'earmarked' | 'celebrated'>;

/** Goal state (earmarks). Persisted locally; the funds never leave the wallet. */
export function useSavingsGoals() {
  const [stored, setStored] = usePersistedState<Goal[]>(GOALS_KEY, []);
  const goals = useMemo(() => sanitizeGoals(stored), [stored]);

  const addGoal = useCallback(
    (g: NewGoal) => {
      const id = `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      setStored((prev) => [...sanitizeGoals(prev), { ...g, id, earmarked: 0, createdAt: Date.now() }]);
      return id;
    },
    [setStored]
  );

  const updateGoal = useCallback(
    (id: string, patch: Partial<Omit<Goal, 'id' | 'createdAt'>>) =>
      setStored((prev) => sanitizeGoals(prev).map((g) => (g.id === id ? { ...g, ...patch } : g))),
    [setStored]
  );

  const removeGoal = useCallback(
    (id: string) => setStored((prev) => sanitizeGoals(prev).filter((g) => g.id !== id)),
    [setStored]
  );

  /** delta > 0 sets aside, delta < 0 releases. The balance is the real wallet balance of the goal's token. */
  const adjust = useCallback(
    (id: string, delta: number, balance: number): AdjustResult => {
      const goal = goals.find((g) => g.id === id);
      if (!goal) return { ok: false, reason: 'invalid' };
      const res = adjustEarmark(goal, delta, balance, goals);
      if (res.ok) setStored((prev) => sanitizeGoals(prev).map((g) => (g.id === id ? { ...g, earmarked: res.earmarked } : g)));
      return res;
    },
    [goals, setStored]
  );

  return { goals, addGoal, updateGoal, removeGoal, adjust };
}
