/**
 * Random word positions for the "confirm your recovery phrase" step.
 * Uses crypto.getRandomValues with rejection sampling (no modulo bias).
 */
export type RandomBytesFn = (arr: Uint32Array) => Uint32Array;

function randomBelow(max: number, fill: RandomBytesFn): number {
  if (max <= 0) return 0;
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  for (let i = 0; i < 100; i++) {
    fill(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
  return buf[0] % max;
}

const defaultFill: RandomBytesFn = (arr) => crypto.getRandomValues(arr);

/** `count` distinct positions (0-based) out of `wordCount`, sorted ascending. */
export function pickVerifyIndices(wordCount: number, count = 3, fill: RandomBytesFn = defaultFill): number[] {
  const n = Math.max(0, Math.floor(wordCount));
  const k = Math.min(count, n);
  const picked = new Set<number>();
  while (picked.size < k) picked.add(randomBelow(n, fill));
  return [...picked].sort((a, b) => a - b);
}

/** The correct word plus two other distinct words from the same phrase, in alphabetical order. */
export function pickVerifyChoices(words: string[], index: number, fill: RandomBytesFn = defaultFill): string[] {
  const correct = words[index];
  const others = [...new Set(words.filter((w, i) => i !== index && w !== correct))];
  const chosen: string[] = [];
  while (chosen.length < 2 && others.length > 0) {
    chosen.push(others.splice(randomBelow(others.length, fill), 1)[0]);
  }
  return [correct, ...chosen].sort((a, b) => a.localeCompare(b));
}
