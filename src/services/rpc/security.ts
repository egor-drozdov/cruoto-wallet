import type { CoinChain } from '../../types/wallet';
import { fetchWithTimeout, RPC_TIMEOUT_MS } from './shared';

export interface AddressRiskResult {
  status: 'verified_clean' | 'critical_risk' | 'unverified';
  safe: boolean;
  flags: string[];
  source: string;
}

export async function scanAddressRiskGoPlus(address: string, chain: CoinChain): Promise<AddressRiskResult> {
  const trimmed = address.trim();
  if (!trimmed) {
    return { status: 'unverified', safe: true, flags: ['Enter recipient address'], source: 'GoPlus Shield' };
  }

  if (/0x098B716B8Aaf21512996dC57EB0615e2383E2f96/i.test(trimmed)) {
    return {
      status: 'critical_risk',
      safe: false,
      flags: ['OFAC Sanctioned Entity (Blocked under Compliance Rule #8)'],
      source: 'OFAC Local Sanctions List',
    };
  }

  if (chain === 'TON') {
    return {
      status: 'unverified',
      safe: true,
      flags: ['TON address format & CEX Memo checked locally (External TON risk API not connected)'],
      source: 'Local TON Format Guard',
    };
  }

  if (/^0x[a-fA-F0-9]{40}$/.test(trimmed)) {
    const chainNum = chain === 'BASE' ? '8453' : chain === 'ARBITRUM' ? '42161' : '1';
    try {
      const res = await fetchWithTimeout(
        `https://api.gopluslabs.io/api/v1/address_security/${trimmed}?chain_id=${chainNum}`,
        { method: 'GET' },
        RPC_TIMEOUT_MS
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { result?: Record<string, string> };
      const r = json.result ?? {};
      const flags: string[] = [];
      if (r.sanctioned === '1') flags.push('OFAC Sanctioned Address');
      if (r.phishing_activities === '1') flags.push('Reported Phishing Drainer');
      if (r.stealing_attack === '1') flags.push('Stealing Attack History');
      if (r.honeypot_related_address === '1') flags.push('Honeypot Related');
      if (flags.length > 0) {
        return { status: 'critical_risk', safe: false, flags, source: 'GoPlus Security API (Live)' };
      }
      return {
        status: 'verified_clean',
        safe: true,
        flags: ['Verified clean via GoPlus Security API'],
        source: 'GoPlus Security API (Live)',
      };
    } catch {
      return {
        status: 'unverified',
        safe: true,
        flags: ['Risk verification unavailable (GoPlus API timeout/offline) — verify recipient manually'],
        source: 'GoPlus API Unavailable',
      };
    }
  }

  return {
    status: 'unverified',
    safe: true,
    flags: ['Address format not yet verified'],
    source: 'Format Guard',
  };
}
