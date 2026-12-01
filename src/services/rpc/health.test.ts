import { describe, expect, it, beforeEach } from 'vitest';
import {
  checkAllNetworks,
  checkNetwork,
  classifyLevel,
  clearHealthCache,
  HEALTH_CHAINS,
  summarizeHealth,
  type Probe,
} from './health';

describe('network health', () => {
  beforeEach(() => clearHealthCache());

  it('classifies levels', () => {
    expect(classifyLevel(true, 200, 0)).toBe('up');
    expect(classifyLevel(true, 5000, 0)).toBe('degraded');
    expect(classifyLevel(true, 200, 1)).toBe('degraded');
    expect(classifyLevel(false, 0, 3)).toBe('down');
  });

  it('tries every failover node before marking down', async () => {
    const tried: string[] = [];
    const probe: Probe = async (_c, url) => {
      tried.push(url);
      throw new Error('x');
    };
    const r = await checkNetwork('BASE', probe, ['a', 'b', 'c']);
    expect(r.level).toBe('down');
    expect(tried).toEqual(['a', 'b', 'c']);
    expect(r.nodesTried).toBe(3);
  });

  it('uses the failover node and reports degraded', async () => {
    const probe: Probe = async (_c, url) => {
      if (url === 'a') throw new Error('x');
      return { latencyMs: 120, block: 99 };
    };
    const r = await checkNetwork('TRON', probe, ['a', 'b']);
    expect(r).toMatchObject({ level: 'degraded', block: 99, nodesTried: 2 });
  });

  it('summarizes', () => {
    expect(summarizeHealth([{ level: 'up' }, { level: 'up' }]).overall).toBe('up');
    expect(summarizeHealth([{ level: 'up' }, { level: 'down' }]).overall).toBe('degraded');
    expect(summarizeHealth([{ level: 'down' }, { level: 'down' }]).overall).toBe('down');
    expect(summarizeHealth([{ level: 'degraded' }, { level: 'up' }])).toMatchObject({ up: 1, degraded: 1, total: 2 });
  });

  it('checks all 8 networks in parallel and caches', async () => {
    let calls = 0;
    const probe: Probe = async () => {
      calls += 1;
      return { latencyMs: 50, block: 1 };
    };
    const a = await checkAllNetworks(false, probe);
    expect(a.map((n) => n.chain)).toEqual(HEALTH_CHAINS);
    expect(HEALTH_CHAINS).toHaveLength(8);
    await checkAllNetworks(false, probe);
    expect(calls).toBe(8);
    await checkAllNetworks(true, probe);
    expect(calls).toBe(16);
  });
});
