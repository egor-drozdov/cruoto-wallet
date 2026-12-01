import { describe, expect, it } from 'vitest';
import { generateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
import { mnemonicNew } from '@ton/crypto';
import { parseImportPhrase, openKeyfile, normalizePhrase } from './phraseImport';
import { createNewMnemonic, exportCruotoKeyfile } from './cryptoCore';

const M12 = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

describe('parseImportPhrase', () => {
  it('accepts 12 and 24 words with messy whitespace, case and numbering', async () => {
    const r = await parseImportPhrase('  ' + M12.toUpperCase().replace(/ /g, '\n\t ') + ' ');
    expect(r).toEqual({ ok: true, phrase: M12, words: 12 });
    const m24 = generateMnemonic(wordlist, 256);
    const numbered = m24.split(' ').map((w, i) => `${i + 1}. ${w}`).join(', ');
    const r2 = await parseImportPhrase(numbered);
    expect(r2.ok && r2.phrase).toBe(m24);
  });
  it('round-trips phrases made by createNewMnemonic', async () => {
    for (const n of [12, 24] as const) {
      const r = await parseImportPhrase(createNewMnemonic(n));
      expect(r.ok && r.words).toBe(n);
    }
  });
  it('explains bad checksum, unknown word, wrong count and empty input', async () => {
    const bad = M12.replace('about', 'abandon');
    const a = await parseImportPhrase(bad);
    expect(!a.ok && a.reason).toBe('checksum');
    const b = await parseImportPhrase('abandon zzzzqq ' + M12);
    expect(!b.ok && b.reason).toBe('unknown-word');
    const c = await parseImportPhrase('abandon abandon abandon');
    expect(!c.ok && c.reason).toBe('count');
    const d = await parseImportPhrase('   ');
    expect(!d.ok && d.reason).toBe('empty');
  });
  it('rejects a TON-native 24-word phrase with a clear reason', async () => {
    // Tonkeeper-style phrase from the TON library: not BIP-39 (checksum fails with overwhelming probability)
    let words: string[] = [];
    for (let i = 0; i < 20; i++) {
      words = await mnemonicNew(24);
      const bip = await parseImportPhrase(words.join(' '));
      if (!bip.ok) {
        expect(bip.reason).toBe('ton-native');
        return;
      }
    }
    throw new Error('could not produce a non-BIP-39 TON phrase');
  }, 60_000);
});

describe('openKeyfile', () => {
  it('has clear errors and opens a good backup', async () => {
    expect((await openKeyfile('', 'x')).ok).toBe(false);
    expect((await openKeyfile('not json', 'x')).ok).toBe(false);
    expect((await openKeyfile('{"format":"other"}', 'x')).ok).toBe(false);
    const file = await exportCruotoKeyfile(M12, 'correct horse battery');
    const noPw = await openKeyfile(file, '');
    expect(noPw.ok).toBe(false);
    const wrong = await openKeyfile(file, 'wrong password');
    expect(!wrong.ok && wrong.message).toMatch(/wrong password/);
    const good = await openKeyfile(file, 'correct horse battery');
    expect(good).toEqual({ ok: true, phrase: M12 });
  }, 60_000);
});

describe('normalizePhrase', () => {
  it('collapses whitespace and lowercases', () => {
    expect(normalizePhrase(' A\n B  C ')).toBe('a b c');
  });
});
