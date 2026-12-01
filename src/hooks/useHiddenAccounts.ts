import { useCallback, useState } from 'react';
import { canHide, hideIndex, readHidden, restoreIndex, writeHidden } from '../utils/hiddenAccounts';

export function useHiddenAccounts(allIndices: number[], enabled: boolean) {
  const [hidden, setHidden] = useState<number[]>(() => readHidden());
  const effective = enabled ? hidden.filter((i) => allIndices.includes(i)) : [];

  const hide = useCallback(
    (index: number) => {
      const next = hideIndex(index, allIndices, hidden);
      setHidden(next);
      writeHidden(next);
    },
    [allIndices, hidden]
  );
  const restore = useCallback(
    (index: number) => {
      const next = restoreIndex(index, hidden);
      setHidden(next);
      writeHidden(next);
    },
    [hidden]
  );
  return { hidden: effective, hide, restore, canHide: (i: number) => enabled && canHide(i, allIndices, effective) };
}
