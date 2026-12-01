import { describe, expect, it } from 'vitest';
import { mapOwnedGifts, type TgOwnedGift } from './gifts';

const fixture: TgOwnedGift[] = [
  { type: 'regular', send_date: 1700000000, gift: { id: '5170145012310081615', star_count: 50, sticker: { file_id: 'F1', emoji: '🧸', thumbnail: { file_id: 'T1' } } } },
  { type: 'regular', send_date: 1700000001, was_refunded: true, gift: { id: 'x', star_count: 15 } },
  { type: 'unique', send_date: 1700000002, gift: { name: 'PlushPepe-42', base_name: 'Plush Pepe', number: 42, model: { name: 'Frog', sticker: { file_id: 'F2', emoji: '🐸', thumbnail: { file_id: 'T2' } } }, symbol: { name: 'Crown' }, backdrop: { name: 'Emerald' }, is_from_blockchain: true } },
  { type: 'unique', gift: { name: 'Burned-1', is_burned: true } },
];

describe('mapOwnedGifts', () => {
  it('maps regular and unique gifts, skips refunded and burned', () => {
    const out = mapOwnedGifts(fixture, (id) => `/p/${id}`);
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ type: 'regular', isUnique: false, starCount: 50, emoji: '🧸', imageUrl: '/p/T1' });
    expect(out[1]).toMatchObject({ type: 'unique', isUnique: true, title: 'Plush Pepe', number: 42, model: 'Frog', symbol: 'Crown', backdrop: 'Emerald', nftName: 'PlushPepe-42', isFromBlockchain: true, imageUrl: '/p/T2' });
  });
  it('works without thumbnails', () => {
    const out = mapOwnedGifts([{ type: 'regular', gift: { id: '1', star_count: 5 } }], () => 'x');
    expect(out[0].imageUrl).toBeUndefined();
  });
});
