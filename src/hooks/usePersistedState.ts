import { useEffect, useRef, useState } from 'react';

export function readPersistedJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * D24: Unified localStorage-backed state hook.
 * - Wraps reads and writes in try/catch (safe in private/incognito mode).
 * - Detects QuotaExceededError and invokes optional onQuotaError callback ("Storage is full").
 */
export function usePersistedState<T>(
  key: string,
  initialValue: T,
  onQuotaError?: () => void
): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => readPersistedJson<T>(key, initialValue));
  const quotaCbRef = useRef(onQuotaError);
  quotaCbRef.current = onQuotaError;

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch (err) {
      const isQuota =
        err instanceof DOMException &&
        (err.name === 'QuotaExceededError' ||
          err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
          err.code === 22);
      if (isQuota) {
        quotaCbRef.current?.();
      }
    }
  }, [key, state]);

  return [state, setState];
}
