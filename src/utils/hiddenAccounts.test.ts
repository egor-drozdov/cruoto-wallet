import { describe, it, expect } from 'vitest';
import { canHide, hideIndex, parseHidden, restoreIndex, visibleIndices } from './hiddenAccounts';

describe('hidden accounts', () => {
  it('parses safely', () => {
    expect(parseHidden(null)).toEqual([]);
    expect(parseHidden('nope')).toEqual([]);
    expect(parseHidden('[3,1,1,"x",0,-2]')).toEqual([1, 3]);
  });
  it('never hides the main account', () => {
    expect(canHide(0, [0, 1], [])).toBe(false);
    expect(hideIndex(0, [0, 1], [])).toEqual([]);
  });
  it('hides and restores', () => {
    const h = hideIndex(2, [0, 1, 2], []);
    expect(h).toEqual([2]);
    expect(visibleIndices([0, 1, 2], h)).toEqual([0, 1]);
    expect(restoreIndex(2, h)).toEqual([]);
  });
  it('ignores unknown or already hidden indices', () => {
    expect(canHide(5, [0, 1], [])).toBe(false);
    expect(canHide(1, [0, 1], [1])).toBe(false);
  });
});
