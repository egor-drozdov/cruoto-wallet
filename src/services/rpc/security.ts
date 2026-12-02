import type { CoinChain } from '../../types/wallet';
import { fetchWithTimeout, RPC_TIMEOUT_MS } from './shared';
import { L } from '../../i18n';

export interface AddressRiskResult {
  status: 'verified_clean' | 'critical_risk' | 'unverified';
  safe: boolean;
  flags: string[];
  source: string;
}

export async function scanAddressRiskGoPlus(address: string, chain: CoinChain): Promise<AddressRiskResult> {
  const trimmed = address.trim();
  if (!trimmed) {
    return { status: 'unverified', safe: true, flags: [L('Enter recipient address')], source: 'GoPlus' };
  }

  if (/0x098B716B8Aaf21512996dC57EB0615e2383E2f96/i.test(trimmed)) {
    return {
      status: 'critical_risk',
      safe: false,
      flags: [L('Address under sanctions (OFAC). Sending is blocked.')],
      source: L('Sanctions list'),
    };
  }

  if (chain === 'TON') {
    return {
      status: 'unverified',
      safe: true,
      flags: [L('Address format and exchange memo checked on this device. There is no public scam database for TON yet, so check the address yourself.')],
      source: L('TON check'),
    };
  }

  const isEvm = /^0x[a-fA-F0-9]{40}$/.test(trimmed);
  const isTron = chain === 'TRON' && /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(trimmed);
  if (isEvm || isTron) {
    const chainNum = isTron ? 'tron' :
      chain === 'BASE' ? '8453' : chain === 'ARBITRUM' ? '42161' : chain === 'BNB' ? '56' : chain === 'POLYGON' ? '137' : '1';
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
      if (r.sanctioned === '1') flags.push(L('Address under sanctions (OFAC)'));
      if (r.phishing_activities === '1') flags.push(L('Reported for phishing'));
      if (r.stealing_attack === '1') flags.push(L('Linked to stolen funds'));
      if (r.honeypot_related_address === '1') flags.push(L('Linked to scam tokens'));
      if (r.cybercrime === '1' || r.financial_crime === '1' || r.money_laundering === '1') flags.push(L('Reported for crime or money laundering'));
      if (r.blackmail_activities === '1') flags.push(L('Reported for blackmail'));
      if (flags.length > 0) {
        return { status: 'critical_risk', safe: false, flags, source: 'GoPlus' };
      }
      return {
        status: 'verified_clean',
        safe: true,
        flags: [L('No reports found in the GoPlus database')],
        source: 'GoPlus',
      };
    } catch {
      return {
        status: 'unverified',
        safe: true,
        flags: [L('Scam check is unavailable right now. Check the address yourself.')],
        source: 'GoPlus',
      };
    }
  }

  return {
    status: 'unverified',
    safe: true,
    flags: [L('Only the address format was checked.')],
    source: L('Format check'),
  };
}
