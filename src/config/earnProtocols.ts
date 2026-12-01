/**
 * TON-ecosystem earn options only (Telegram rules: no non-TON links). Links were checked to be live
 * on 2026-12-02. Cruoto does not manage, audit or endorse these third-party protocols.
 */
export type EarnCategory = 'staking' | 'lending' | 'liquidity' | 'trading';

export interface EarnProtocol {
  id: string;
  name: string;
  category: EarnCategory;
  url: string;
  /** DefiLlama yields pool id, only where one clean pool matches the product. */
  llamaPool?: string;
}

export const EARN_CATEGORIES: EarnCategory[] = ['staking', 'lending', 'liquidity', 'trading'];

export const TON_EARN: EarnProtocol[] = [
  {
    id: 'tonstakers', name: 'Tonstakers', category: 'staking', url: 'https://tonstakers.com',
  },
  {
    id: 'bemo', name: 'bemo', category: 'staking', url: 'https://bemo.fi',
  },
  {
    id: 'hipo', name: 'Hipo', category: 'staking', url: 'https://hipo.finance',
    llamaPool: '691a2aaa-cef5-4a6a-a3f3-86170fada8f4',
  },
  {
    id: 'kton', name: 'Whales / KTON', category: 'staking', url: 'https://kton.io',
    llamaPool: 'f460f11b-da27-5a61-8b07-3d812ca3b9a1',
  },
  {
    id: 'evaa', name: 'EVAA', category: 'lending', url: 'https://evaa.finance',
  },
  {
    id: 'stonfi', name: 'STON.fi', category: 'liquidity', url: 'https://ston.fi',
  },
  {
    id: 'dedust', name: 'DeDust', category: 'liquidity', url: 'https://dedust.io',
  },
  {
    id: 'affluent', name: 'Affluent', category: 'liquidity', url: 'https://affluent.org',
  },
  {
    id: 'storm', name: 'Storm Trade', category: 'trading', url: 'https://storm.tg',
  },
];
