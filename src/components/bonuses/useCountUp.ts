import { useEffect, useRef, useState } from 'react';

function reduced(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Animates a number towards `target` (ease-out). With fromZero the first render counts up from 0. */
export function useCountUp(target: number, ms = 700, fromZero = false): number {
  const [value, setValue] = useState(fromZero ? 0 : target);
  const current = useRef(fromZero ? 0 : target);
  useEffect(() => {
    if (reduced() || current.current === target) {
      current.current = target;
      setValue(target);
      return;
    }
    const a = current.current;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      current.current = a + (target - a) * e;
      setValue(current.current);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return value;
}
