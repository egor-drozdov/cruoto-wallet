/**
 * Remembers whether the vault secret is a numeric PIN or a password, so the unlock screen opens
 * with the right input (keypad or text field). Only the kind is stored, never the secret or its length.
 */
const KEY = 'cruoto_secret_kind_v1';

export type SecretKind = 'pin' | 'password';

export const secretKindOf = (secret: string): SecretKind => (/^\d+$/.test(secret) ? 'pin' : 'password');

export function rememberSecretKind(secret: string): void {
  try {
    localStorage.setItem(KEY, secretKindOf(secret));
  } catch {
    /* storage unavailable: the unlock screen falls back to the keypad */
  }
}

/** Keypad for vaults created before this was stored, as before. */
export function preferredUnlockMode(): SecretKind {
  try {
    return localStorage.getItem(KEY) === 'password' ? 'password' : 'pin';
  } catch {
    return 'pin';
  }
}
