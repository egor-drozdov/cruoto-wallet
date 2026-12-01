import { describe, it, expect } from 'vitest';
import { parseLlamaChart } from './earnYields';

describe('parseLlamaChart', () => {
  const now = Date.parse('2026-12-02T00:00:00Z');
  it('takes the last point', () => {
    const r = parseLlamaChart({ data: [{ apy: 1, timestamp: '2026-11-01T00:00:00Z' }, { apy: 16.7, timestamp: '2026-12-01T22:00:00Z' }] }, now);
    expect(r?.apy).toBe(16.7);
  });
  it('rejects stale, absurd or malformed data', () => {
    expect(parseLlamaChart({ data: [{ apy: 5, timestamp: '2026-01-01T00:00:00Z' }] }, now)).toBeNull();
    expect(parseLlamaChart({ data: [{ apy: 9999, timestamp: '2026-12-01T00:00:00Z' }] }, now)).toBeNull();
    expect(parseLlamaChart({ data: [] }, now)).toBeNull();
    expect(parseLlamaChart(null, now)).toBeNull();
  });
});
