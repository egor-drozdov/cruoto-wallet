import { describe, expect, it } from 'vitest';
import { pickVerifyChoices, pickVerifyIndices } from './phraseVerify';

describe('pickVerifyIndices', () => {
  for (const n of [12, 24]) {
    it(`gives 3 distinct sorted in-range positions for ${n} words`, () => {
      for (let i = 0; i < 300; i++) {
        const r = pickVerifyIndices(n);
        expect(r).toHaveLength(3);
        expect(new Set(r).size).toBe(3);
        expect([...r].sort((a, b) => a - b)).toEqual(r);
        for (const x of r) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThan(n);
          expect(Number.isInteger(x)).toBe(true);
        }
      }
    });
  }

  it('reaches positions beyond 12 for a 24-word phrase and is not constant', () => {
    const seen = new Set<string>();
    const positions = new Set<number>();
    for (let i = 0; i < 300; i++) {
      const r = pickVerifyIndices(24);
      seen.add(r.join(','));
      r.forEach((x) => positions.add(x));
    }
    expect(seen.size).toBeGreaterThan(20);
    expect(Math.max(...positions)).toBeGreaterThan(12);
    expect(positions.size).toBeGreaterThan(18);
  });

  it('is not stuck on the old 3, 7, 11', () => {
    let same = 0;
    for (let i = 0; i < 200; i++) if (pickVerifyIndices(12).join() === '2,6,10') same++;
    expect(same).toBeLessThan(5);
  });

  it('uses the injected random source', () => {
    let c = 0;
    const r = pickVerifyIndices(12, 3, (a) => { a[0] = c++; return a; });
    expect(r).toEqual([0, 1, 2]);
  });
});

describe('pickVerifyChoices', () => {
  it('contains the right word and distinct alternatives', () => {
    const words = 'a b c d e f g h i j k l'.split(' ');
    const c = pickVerifyChoices(words, 5);
    expect(c).toContain('f');
    expect(new Set(c).size).toBe(3);
  });
  it('survives repeated words', () => {
    const c = pickVerifyChoices(['x', 'x', 'x', 'y'], 0);
    expect(c).toEqual(['x', 'y']);
  });
});
