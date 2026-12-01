import { wordlist } from '@scure/bip39/wordlists/english';
import { validateMnemonic } from '@scure/bip39';
import { mnemonicValidate } from '@ton/crypto';
import { L } from '../i18n';
import { importCruotoKeyfile } from './cryptoCore';

export type PhraseImportResult =
  | { ok: true; phrase: string; words: number }
  | { ok: false; reason: 'empty' | 'count' | 'unknown-word' | 'checksum' | 'ton-native'; message: string };

const VALID_COUNTS = [12, 15, 18, 21, 24];

/** Lower-case, drop numbering and punctuation ("1. Word,"), collapse whitespace. */
export function normalizePhrase(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^a-z]+/g, ' ')
    .trim();
}

/**
 * Checks a pasted recovery phrase. Accepts 12/15/18/21/24-word BIP-39 English phrases (MetaMask, Trust,
 * Tonkeeper's BIP-39 style, Ledger and others). Tonkeeper's older TON-native 24-word phrases are a
 * different standard without a BIP-39 checksum; they are rejected with an explanation, because this
 * wallet derives Ethereum, TRON and Bitcoin keys from a BIP-39 seed.
 */
export async function parseImportPhrase(input: string): Promise<PhraseImportResult> {
  const phrase = normalizePhrase(input);
  if (!phrase) return { ok: false, reason: 'empty', message: L('Paste your recovery phrase first.') };
  const words = phrase.split(' ');
  const unknown = words.filter((w) => !wordlist.includes(w));
  if (unknown.length > 0) {
    return {
      ok: false,
      reason: 'unknown-word',
      message: L('Word "{w}" is not in the BIP-39 English list. Check the spelling.', { w: unknown[0] }),
    };
  }
  if (!VALID_COUNTS.includes(words.length)) {
    return {
      ok: false,
      reason: 'count',
      message: L('A recovery phrase has 12 or 24 words, you entered {n}.', { n: words.length }),
    };
  }
  if (validateMnemonic(phrase, wordlist)) return { ok: true, phrase, words: words.length };
  let tonNative = false;
  if (words.length === 24) {
    try {
      tonNative = await mnemonicValidate(words);
    } catch {
      tonNative = false;
    }
  }
  if (tonNative) {
    return {
      ok: false,
      reason: 'ton-native',
      message: L('This looks like an older TON-only 24-word phrase. Cruoto needs a standard BIP-39 phrase for all networks. In Tonkeeper, create a new wallet with a standard phrase and send your funds to it.'),
    };
  }
  return {
    ok: false,
    reason: 'checksum',
    message: L('The words are valid, but the phrase checksum does not match. A word is probably wrong or out of order.'),
  };
}

export type KeyfileImportResult =
  | { ok: true; phrase: string }
  | { ok: false; message: string };

/** Opens an encrypted .cruoto backup, with a human message for each failure. */
export async function openKeyfile(content: string, password: string): Promise<KeyfileImportResult> {
  if (!content.trim()) return { ok: false, message: L('Choose a .cruoto backup file first.') };
  let parsed: { format?: string };
  try {
    parsed = JSON.parse(content) as { format?: string };
  } catch {
    return { ok: false, message: L('This file is not a Cruoto backup (it could not be read).') };
  }
  if (!parsed || parsed.format !== 'CRUOTO_ENCRYPTED_KEYFILE_V1') {
    return { ok: false, message: L('This file is not a Cruoto backup (it could not be read).') };
  }
  if (!password) return { ok: false, message: L('Enter the password you set when you made the backup.') };
  const phrase = await importCruotoKeyfile(content, password);
  if (!phrase) {
    return { ok: false, message: L('Could not open the backup: wrong password or damaged file.') };
  }
  return { ok: true, phrase };
}
