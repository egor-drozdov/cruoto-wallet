/**
 * Verified TON ecosystem projects. Only projects that run on TON are listed (Telegram rules).
 * Checked 2026-12-02: official site responds and the project is operating. Not an endorsement.
 */
import { L } from '../i18n';

export interface EcoProject {
  id: string;
  name: string;
  url: string;
  tag: 'Trading' | 'Staking' | 'Lending' | 'NFT & gifts' | 'Names' | 'Explorer';
  blurb: () => string;
  /** Logo shipped in /public (optional); otherwise a letter tile is drawn. */
  logo?: string;
  hue: number;
  featured?: boolean;
}

export const ECOSYSTEM: EcoProject[] = [
  { id: 'fragment', name: 'Fragment', url: 'https://fragment.com', tag: 'NFT & gifts', blurb: () => L('Official marketplace for Telegram usernames, numbers and gifts.'), hue: 200, featured: true },
  { id: 'getgems', name: 'Getgems', url: 'https://getgems.io', tag: 'NFT & gifts', blurb: () => L('NFT marketplace on TON.'), hue: 270 },
  { id: 'ston', name: 'STON.fi', url: 'https://ston.fi', tag: 'Trading', blurb: () => L('Decentralized exchange on TON.'), hue: 215 },
  { id: 'dedust', name: 'DeDust', url: 'https://dedust.io', tag: 'Trading', blurb: () => L('Decentralized exchange and liquidity on TON.'), hue: 330 },
  { id: 'tonstakers', name: 'Tonstakers', url: 'https://tonstakers.com', tag: 'Staking', blurb: () => L('Liquid staking of TON. Rewards vary and are not guaranteed.'), logo: 'protocols/tonstakers.png', hue: 205 },
  { id: 'hipo', name: 'Hipo', url: 'https://hipo.finance', tag: 'Staking', blurb: () => L('Liquid staking of TON. Rewards vary and are not guaranteed.'), logo: 'protocols/hipo.png', hue: 25 },
  { id: 'evaa', name: 'EVAA', url: 'https://evaa.finance', tag: 'Lending', blurb: () => L('Lending and borrowing protocol on TON.'), hue: 150 },
  { id: 'dns', name: 'TON DNS', url: 'https://dns.ton.org', tag: 'Names', blurb: () => L('Human-readable .ton domain names.'), hue: 190 },
  { id: 'tonviewer', name: 'Tonviewer', url: 'https://tonviewer.com', tag: 'Explorer', blurb: () => L('Blockchain explorer: check any address or transaction.'), hue: 240 },
];

/** Bare minimum sanity check used by tests. */
export function isHttpsUrl(u: string): boolean {
  try {
    return new URL(u).protocol === 'https:';
  } catch {
    return false;
  }
}
