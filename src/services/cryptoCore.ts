import { Buffer } from 'buffer';
import { L } from '../i18n';
import { generateMnemonic, validateMnemonic } from '@scure/bip39';
import { wordlist } from '@scure/bip39/wordlists/english';
import { WalletContractV5R1 } from '@ton/ton';
import { mnemonicToAccount } from 'viem/accounts';
import type { DerivedAccount, EncryptedVaultBlob } from '../types/wallet';
import { addressMismatch, FAMILY_LABEL } from './addressing';
import { deriveBitcoin, deriveTron } from './chains/derive';
import { tonKeys } from './chains/tonKeys';
import type { CoinChain } from '../types/wallet';

// OWASP 2024+ recommended PBKDF2-SHA256 iterations (>= 600,000)
export const PBKDF2_ITERATIONS = 600_000;

// Fixed plaintext byte length for vault slots so primary and decoy ciphertexts are identical in size (A6)
const VAULT_SLOT_PADDED_BYTES = 320;

export interface SecretStrengthResult {
  score: 0 | 1 | 2 | 3;
  label: 'Weak' | 'Fair' | 'Strong' | 'Very strong';
  isRecommended: boolean;
  hint: string;
}

/**
 * Evaluates PIN or Password strength (A1).
 * - PIN mode: 6–12 digits (8+ recommended).
 * - Password mode: 8+ characters with mixed classes recommended.
 */
// Passwords and PINs that attackers try first. Rated Weak, so they cannot protect a vault.
const COMMON_SECRETS = new Set([
  'password', 'password1', 'password12', 'password123', 'passw0rd', 'p@ssw0rd', 'p@ssword',
  'qwerty123', 'qwertyuiop', 'qwerty12345', '1q2w3e4r', '1q2w3e4r5t', 'zaq12wsx', 'iloveyou',
  'admin123', 'welcome1', 'letmein1', 'monkey123', 'football', 'baseball', 'superman',
  'sunshine', 'princess', 'trustno1', 'abcd1234', 'abc12345', 'asdfghjkl', 'asdf1234',
  'changeme', 'cruoto123', 'bitcoin123', 'crypto123', 'wallet123', 'ytrewq123', 'parol123',
  '11111111', '12341234', '12121212', '11223344', '88888888', '00000000', '696969',
  '121212', '112233', '123123', '123321', '654321', '159753', '147258', '147258369',
  '159357', '789456', '789456123', '520520', '131313', '777777', '666666', '000000',
]);

function isTrivialSecret(secret: string): boolean {
  const s = secret.toLowerCase();
  if (COMMON_SECRETS.has(s)) return true;
  if (/^(.)\1+$/.test(s)) return true; // aaaaaaaa, 111111
  if (/^(.{1,3})\1{2,}$/.test(s)) return true; // ababab, 123123123
  const digits = '01234567890123456789';
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const rows = 'qwertyuiopasdfghjklzxcvbnm';
  for (const seq of [digits, letters, rows]) {
    if (s.length >= 6 && (seq.includes(s) || seq.split('').reverse().join('').includes(s))) return true;
  }
  return false;
}

export function evaluateSecretStrength(secret: string, mode: 'pin' | 'password'): SecretStrengthResult {
  const len = secret.length;
  if (mode === 'pin') {
    const uniqueDigits = new Set(secret.split('')).size;
    const isSequential = /012345|123456|234567|345678|456789|987654|876543|765432|654321|543210/.test(secret);
    // 19xx/20xx birth-year style PINs such as 011990 or 19900101
    const looksLikeDate = /^(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])(19|20)?\d\d$/.test(secret) || /^(19|20)\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(secret);
    if (len < 6 || uniqueDigits <= 2 || isSequential || isTrivialSecret(secret) || looksLikeDate) {
      return {
        score: 0,
        label: 'Weak',
        isRecommended: false,
        hint: L('Use 8–12 non-repeating digits, or switch to Password mode.'),
      };
    }
    if (len < 8) {
      return {
        score: 1,
        label: 'Fair',
        isRecommended: false,
        hint: L('6–7 digits work, but 8+ digits or a password is much safer offline.'),
      };
    }
    if (len < 10) {
      return {
        score: 2,
        label: 'Strong',
        isRecommended: true,
        hint: L('Good PIN length. A mixed password is even harder to brute-force offline.'),
      };
    }
    return {
      score: 3,
      label: 'Very strong',
      isRecommended: true,
      hint: L('Strong numeric PIN.'),
    };
  }

  // Password mode
  if (len < 8) {
    return {
      score: 0,
      label: 'Weak',
      isRecommended: false,
      hint: L('Password must be at least 8 characters.'),
    };
  }
  if (isTrivialSecret(secret) || /^[a-z]+\d{0,4}$/i.test(secret) && COMMON_SECRETS.has(secret.toLowerCase().replace(/\d+$/, ''))) {
    return {
      score: 0,
      label: 'Weak',
      isRecommended: false,
      hint: L('This password is one of the first that attackers try. Choose another.'),
    };
  }
  let classes = 0;
  if (/[a-z]/.test(secret)) classes += 1;
  if (/[A-Z]/.test(secret)) classes += 1;
  if (/[0-9]/.test(secret)) classes += 1;
  if (/[^a-zA-Z0-9]/.test(secret)) classes += 1;

  if (len >= 12 && classes >= 3) {
    return { score: 3, label: 'Very strong', isRecommended: true, hint: L('Resistant to offline brute-force.') };
  }
  if (len >= 10 || classes >= 3) {
    return { score: 2, label: 'Strong', isRecommended: true, hint: L('Good passphrase strength.') };
  }
  return {
    score: 1,
    label: 'Fair',
    isRecommended: false,
    hint: L('Add uppercase, numbers, or symbols (12+ chars recommended).'),
  };
}

function padVaultPlaintext(json: string): string {
  // Pad with spaces (valid JSON whitespace) to a fixed byte length so ciphertext lengths match
  const enc = new TextEncoder();
  const bytes = enc.encode(json).length;
  if (bytes >= VAULT_SLOT_PADDED_BYTES) return json;
  return json + ' '.repeat(VAULT_SLOT_PADDED_BYTES - bytes);
}

export function createNewMnemonic(wordCount: 12 | 24 = 12): string {
  const strength = wordCount === 24 ? 256 : 128;
  return generateMnemonic(wordlist, strength);
}

/**
 * Validates standard BIP-39 English mnemonics (12, 15, 18, 21, or 24 words).
 */
export function isValidMnemonicPhrase(phrase: string): boolean {
  const cleaned = phrase.trim().toLowerCase().replace(/\s+/g, ' ');
  const words = cleaned.split(' ').filter(Boolean);
  if (![12, 15, 18, 21, 24].includes(words.length)) return false;
  return validateMnemonic(cleaned, wordlist);
}

/**
 * 100% Standard Official Account Derivation (P1-2 Hardened):
 * - TON: Standard WalletContractV5R1 (W5) from the EXACT mnemonic using standard `subwalletNumber: index`.
 *   Fully recoverable in standard W5-compatible TON wallets — zero custom word suffixes, zero silent fallbacks!
 * - EVM: Standard BIP-44 m/44'/60'/0'/0/{index} (MetaMask / Rabby / Ledger compatible).
 */
export async function deriveMultiChainAccount(
  mnemonic: string,
  index: number,
  name: string,
  isDecoy = false
): Promise<DerivedAccount> {
  const cleaned = mnemonic.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!isValidMnemonicPhrase(cleaned)) {
    throw new Error('Cannot derive account: invalid BIP-39 mnemonic phrase.');
  }
  const words = cleaned.split(' ');

  // 1. Standard EVM EOA derivation (secp256k1 BIP-44 m/44'/60'/0'/0/{index})
  const evmAccount = mnemonicToAccount(cleaned, { addressIndex: index });

  // 2. TON W5 wallet: documented 12/24-word scheme for new vaults, legacy scheme for vaults created earlier
  void words;
  const { wallet: walletV5 } = await tonKeys(cleaned, index);
  const tonAddress = walletV5.address.toString({ bounceable: false, urlSafe: true });

  // 3. TRON (m/44'/195'/0'/0/{index}) and Bitcoin native segwit (m/84'/0'/0'/0/{index})
  const tronAddress = deriveTron(cleaned, index).address;
  const btcAddress = deriveBitcoin(cleaned, index).address;

  return {
    index,
    name,
    tonAddress,
    evmAddress: evmAccount.address,
    tronAddress,
    btcAddress,
    isDecoy,
  };
}

// --- AES-256-GCM Local Vault Encryption (600,000 PBKDF2-SHA256 iterations) ---

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveAesKey(pin: string, salt: Uint8Array, iterations = PBKDF2_ITERATIONS): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptPayload(
  plaintext: string,
  pin: string,
  iterations = PBKDF2_ITERATIONS
): Promise<{ salt: string; iv: string; ciphertext: string; iterations: number }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(pin, salt, iterations);
  const enc = new TextEncoder();
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plaintext));
  return {
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encrypted)),
    iterations,
  };
}

export async function decryptPayload(
  blob: { salt: string; iv: string; ciphertext: string; iterations?: number },
  pin: string
): Promise<string | null> {
  try {
    const salt = fromBase64(blob.salt);
    const iv = fromBase64(blob.iv);
    const data = fromBase64(blob.ciphertext);
    const key = await deriveAesKey(pin, salt, blob.iterations ?? PBKDF2_ITERATIONS);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      data as BufferSource
    );
    return new TextDecoder().decode(decrypted);
  } catch {
    return null;
  }
}

/**
 * Builds an AES-256-GCM vault with indistinguishable decoy slot (Plausible Deniability, A6):
 * - Both primary and decoy plaintexts are padded to identical fixed length (VAULT_SLOT_PADDED_BYTES)
 *   before encryption so inspecting localStorage never reveals ciphertext length differences
 *   between 12/24 words or whether a Decoy PIN is configured.
 * - Both slots use the exact same PBKDF2 iteration count.
 */
export async function buildEncryptedVault(
  primaryMnemonic: string,
  primaryPin: string,
  decoyPin?: string,
  iterations = PBKDF2_ITERATIONS
): Promise<EncryptedVaultBlob> {
  const primaryPlain = padVaultPlaintext(JSON.stringify({ mnemonic: primaryMnemonic, isDecoy: false }));
  const primary = await encryptPayload(primaryPlain, primaryPin, iterations);

  let decoyBlob: { salt: string; iv: string; ciphertext: string };
  if (decoyPin && decoyPin !== primaryPin) {
    const decoyMnemonic = createNewMnemonic(12);
    const decoyPlain = padVaultPlaintext(JSON.stringify({ mnemonic: decoyMnemonic, isDecoy: true }));
    decoyBlob = await encryptPayload(decoyPlain, decoyPin, iterations);
  } else {
    // Indistinguishable random encrypted slot of identical padded size for plausible deniability
    const randomKey = toBase64(crypto.getRandomValues(new Uint8Array(24)));
    const decoyPlain = padVaultPlaintext(JSON.stringify({ mnemonic: createNewMnemonic(12), isDecoy: true }));
    decoyBlob = await encryptPayload(decoyPlain, randomKey, iterations);
  }

  return {
    version: 2,
    iterations: primary.iterations,
    salt: primary.salt,
    iv: primary.iv,
    ciphertext: primary.ciphertext,
    decoySalt: decoyBlob.salt,
    decoyIv: decoyBlob.iv,
    decoyCiphertext: decoyBlob.ciphertext,
    createdAt: Date.now(),
  };
}

/**
 * Unlocks vault with constant-branch decryption across primary and decoy slots (A6):
 * - Preserves backward compatibility with legacy version 1 vaults (120,000 PBKDF2 iterations)
 *   and current version 2 vaults (600,000 PBKDF2 iterations).
 * - ALWAYS runs BOTH primary and decoy PBKDF2+AES-GCM decryption attempts with the same
 *   iteration count before returning, even when the primary slot already succeeded.
 *   Rationale: prevents timing side-channel leakage that could reveal whether a user unlocked
 *   the primary vs. decoy slot or whether a decoy slot is actively checked.
 */
export async function unlockVaultWithPin(
  vault: EncryptedVaultBlob,
  pin: string
): Promise<{ mnemonic: string; isDecoy: boolean } | null> {
  const iters = vault.iterations ?? (vault.version === 1 ? 120_000 : PBKDF2_ITERATIONS);

  const primaryPromise = decryptPayload(
    { salt: vault.salt, iv: vault.iv, ciphertext: vault.ciphertext, iterations: iters },
    pin
  );

  const decoyPromise =
    vault.decoySalt && vault.decoyIv && vault.decoyCiphertext
      ? decryptPayload(
          { salt: vault.decoySalt, iv: vault.decoyIv, ciphertext: vault.decoyCiphertext, iterations: iters },
          pin
        )
      : // Legacy v1 vault without decoy fields: still run a dummy PBKDF2 derivation of equal cost
        deriveAesKey(pin, fromBase64(vault.salt), iters).then(() => null);

  const [primaryRes, decoyRes] = await Promise.all([primaryPromise, decoyPromise]);

  if (primaryRes) {
    const parsed = JSON.parse(primaryRes.trim()) as { mnemonic: string; isDecoy: boolean };
    return { mnemonic: parsed.mnemonic, isDecoy: false };
  }
  if (decoyRes) {
    const parsed = JSON.parse(decoyRes.trim()) as { mnemonic: string; isDecoy: boolean };
    return { mnemonic: parsed.mnemonic, isDecoy: true };
  }
  return null;
}

// --- Encrypted .cruoto Cold-Backup Keyfile ---

export async function exportCruotoKeyfile(mnemonic: string, password: string): Promise<string> {
  const enc = await encryptPayload(JSON.stringify({ app: 'CruotoWallet', mnemonic, exportedAt: Date.now() }), password);
  return JSON.stringify(
    {
      format: 'CRUOTO_ENCRYPTED_KEYFILE_V1',
      cipher: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256',
      ...enc,
    },
    null,
    2
  );
}

export async function importCruotoKeyfile(fileContent: string, password: string): Promise<string | null> {
  try {
    const parsed = JSON.parse(fileContent) as {
      format?: string;
      salt: string;
      iv: string;
      ciphertext: string;
      iterations?: number;
    };
    if (parsed.format !== 'CRUOTO_ENCRYPTED_KEYFILE_V1') return null;
    // The file may come from anyone: refuse absurd KDF settings (tiny = weak, huge = freezes the app).
    const iterations = parsed.iterations ?? 120_000;
    if (!Number.isInteger(iterations) || iterations < 100_000 || iterations > 5_000_000) return null;
    const raw = await decryptPayload(
      { ...parsed, iterations },
      password
    );
    if (!raw) return null;
    const inner = JSON.parse(raw) as { mnemonic: string };
    return isValidMnemonicPhrase(inner.mnemonic) ? inner.mnemonic : null;
  } catch {
    return null;
  }
}

// --- Security Guards: CEX Memo Guard, Phishing Heuristic, Address Formatting, Cross-Chain Mismatch ---

const KNOWN_CEX_PREFIXES: { pattern: RegExp; exchange: string }[] = [
  { pattern: /^(EQ|UQ)D5vcDeNdRN4DXE/i, exchange: 'Bybit' },
  { pattern: /^(EQ|UQ)BynBO23ywHy_Cg/i, exchange: 'OKX' },
  { pattern: /^(EQ|UQ)C_1YoM8RBixN95/i, exchange: 'Binance' },
  { pattern: /^(EQ|UQ)A2kCVNwVsil2EM/i, exchange: 'KuCoin' },
  { pattern: /^(EQ|UQ)BX63RAdgKonDn3/i, exchange: 'MEXC' },
  { pattern: /^(EQ|UQ)Chs2G4L4o3jH2q/i, exchange: 'Gate.io' },
  { pattern: /^(EQ|UQ)Dk2v9J3bK9mP1w/i, exchange: 'HTX' },
];

export function detectCexDepositAddress(address: string): string | null {
  const trimmed = address.trim();
  if (!trimmed) return null;
  for (const item of KNOWN_CEX_PREFIXES) {
    if (item.pattern.test(trimmed)) return item.exchange;
  }
  if (/binance|bybit|okx|kucoin|mexc|gate|htx/i.test(trimmed)) {
    return 'Centralized Exchange (CEX)';
  }
  return null;
}

const KNOWN_PHISHING_DOMAINS = [
  'ton-airdrop-claim.xyz',
  'stonfi-bonus.org',
  'fragment-stars-free.com',
  'uniswap-v4-claim.io',
  'aave-rewards-drop.net',
  'telegram-premium-gift.xyz',
  'cruoto-airdrop.com',
];

export function checkPhishingDomain(urlOrDomain: string): { isPhishing: boolean; reason?: string } {
  const cleaned = urlOrDomain.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
  if (!cleaned) return { isPhishing: false };
  if (KNOWN_PHISHING_DOMAINS.some((d) => cleaned === d || cleaned.endsWith(`.${d}`))) {
    return { isPhishing: true, reason: 'Matches local phishing blocklist.' };
  }
  if (/(ston-?fi|fragrnent|fragement|un1swap|tonkeeper-claim|cru0to)/i.test(cleaned)) {
    return { isPhishing: true, reason: 'Lookalike typosquatting pattern impersonating a known DeFi domain.' };
  }
  return { isPhishing: false };
}

export function detectCrossChainMismatch(address: string, selectedChain: CoinChain): string | null {
  const trimmed = address.trim();
  if (!trimmed || trimmed.endsWith('.ton') || trimmed.endsWith('.eth')) return null;
  const mismatch = addressMismatch(trimmed, selectedChain);
  if (!mismatch) return null;
  return `Network mismatch blocked: this looks like a ${FAMILY_LABEL[mismatch.detected]} address, but you are sending on ${selectedChain}, which needs a ${FAMILY_LABEL[mismatch.expected]} address.`;
}

export function formatHighlightedAddress(addr: string): { prefix: string; middle: string; suffix: string } {
  if (!addr || addr.length < 14) return { prefix: addr, middle: '', suffix: '' };
  return {
    prefix: addr.slice(0, 6),
    middle: '...',
    suffix: addr.slice(-6),
  };
}

// Keep Buffer referenced so bundlers include it cleanly
export const _bufferCheck = typeof Buffer !== 'undefined';
