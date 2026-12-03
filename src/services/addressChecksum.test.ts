import { describe, it, expect } from 'vitest';
import { addressChecksumOk } from './addressing';

const flip = (s: string, i = s.length - 2) => s.slice(0, i) + (s[i] === 'a' ? 'b' : 'a') + s.slice(i + 1);

describe('addressChecksumOk', () => {
  const good = [
    'EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N',
    '0:83dfd552e63729b472fcbcc8c45ebcc6691702558b68ec7527e1ba403a0f31a8',
    '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
    '0xd8da6bf26964af9d7eed9e03e53415d37aa96045',
    'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t',
    'bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq',
    'bc1p5d7rjq7g6rdk2yhzks9smlaqtedr4dekq08ge8ztwac72sfr9rusxg3297',
    '1BvBMSEYstWetqTFn5Au4m4GFg7xJaNVN2',
    '3J98t1WpEZ73CNmQviecrnyiWrnqRhWNLy',
  ];
  it('accepts real addresses of every family', () => {
    for (const a of good) expect(addressChecksumOk(a), a).toBe(true);
  });
  it('rejects one mistyped character', () => {
    for (const a of good.filter((x) => !x.startsWith('0:') && x !== x.toLowerCase())) expect(addressChecksumOk(flip(a)), a).toBe(false);
    expect(addressChecksumOk('EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2X')).toBe(false);
    expect(addressChecksumOk('bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdx')).toBe(false);
  });
  it('rejects garbage', () => {
    expect(addressChecksumOk('')).toBe(false);
    expect(addressChecksumOk('hello')).toBe(false);
  });
});
