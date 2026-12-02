import { describe, expect, it } from 'vitest';
import { formatAmount } from './format';

describe('formatAmount', () => {
  it('groups thousands and trims decimals', () => {
    expect(formatAmount(42998395.041561)).toBe('42 998 395.04');
    expect(formatAmount(1593484.6203)).toBe('1 593 484.62');
    expect(formatAmount(5.80159)).toBe('5.8016');
    expect(formatAmount(0.000152)).toBe('0.000152');
    expect(formatAmount(-2164997623.001)).toBe('-2 164 997 623');
  });
});
