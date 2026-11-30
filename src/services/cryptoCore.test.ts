import { describe, it, expect } from 'vitest';
import {
  buildEncryptedVault,
  createNewMnemonic,
  decryptPayload,
  encryptPayload,
  unlockVaultWithPin,
} from './cryptoCore';
import type { EncryptedVaultBlob } from '../types/wallet';

// Use reduced iterations for fast unit tests while still exercising full Web Crypto PBKDF2 + AES-256-GCM
const FAST_ITERS = 10_000;

describe('cryptoCore vault encryption & migration (D28)', () => {
  it('1. encryptPayload -> decryptPayload returns the original plaintext', async () => {
    const plaintext = 'cruoto-secret-payload-test-2026';
    const pin = 'StrongPass!2026';
    const enc = await encryptPayload(plaintext, pin, FAST_ITERS);
    const dec = await decryptPayload(enc, pin);
    expect(dec).toBe(plaintext);
  });

  it('2. wrong PIN fails to decrypt payload and vault', async () => {
    const mnemonic = createNewMnemonic(12);
    const vault = await buildEncryptedVault(mnemonic, 'MySecret99!', undefined, FAST_ITERS);
    const wrong = await unlockVaultWithPin(vault, 'WrongPass99!');
    expect(wrong).toBeNull();
  });

  it('3. legacy vault version 1 (120,000 iterations, no decoy slot) opens after migration', async () => {
    const mnemonic = createNewMnemonic(12);
    const pin = '482910';
    // Simulate a legacy v1 vault encrypted with 120,000 iterations and NO decoy fields
    const legacyEnc = await encryptPayload(
      JSON.stringify({ mnemonic, isDecoy: false }),
      pin,
      120_000
    );
    const v1Vault: EncryptedVaultBlob = {
      version: 1,
      // Explicitly omit iterations and decoy* fields to test v1 fallback to 120,000 iterations
      salt: legacyEnc.salt,
      iv: legacyEnc.iv,
      ciphertext: legacyEnc.ciphertext,
      createdAt: Date.now() - 1_000_000,
    };

    const unlocked = await unlockVaultWithPin(v1Vault, pin);
    expect(unlocked).not.toBeNull();
    expect(unlocked?.mnemonic).toBe(mnemonic);
    expect(unlocked?.isDecoy).toBe(false);
  });

  it('4. decoy PIN opens decoy wallet while primary PIN opens primary wallet', async () => {
    const primaryMnemonic = createNewMnemonic(12);
    const primaryPin = 'PrimaryPass#88';
    const decoyPin = 'DecoyPass#11';
    const vault = await buildEncryptedVault(primaryMnemonic, primaryPin, decoyPin, FAST_ITERS);

    const primaryRes = await unlockVaultWithPin(vault, primaryPin);
    expect(primaryRes).not.toBeNull();
    expect(primaryRes?.isDecoy).toBe(false);
    expect(primaryRes?.mnemonic).toBe(primaryMnemonic);

    const decoyRes = await unlockVaultWithPin(vault, decoyPin);
    expect(decoyRes).not.toBeNull();
    expect(decoyRes?.isDecoy).toBe(true);
    expect(decoyRes?.mnemonic).not.toBe(primaryMnemonic);
  });

  it('5. vault without Decoy PIN is indistinguishable in structure and ciphertext size from vault with Decoy PIN', async () => {
    const m1 = createNewMnemonic(12);
    const m2 = createNewMnemonic(24);

    const vaultNoDecoy = await buildEncryptedVault(m1, 'PassNoDecoy123', undefined, FAST_ITERS);
    const vaultWithDecoy = await buildEncryptedVault(m2, 'PassWithDecoy123', 'DecoySecret999', FAST_ITERS);

    // Same top-level keys
    expect(Object.keys(vaultNoDecoy).sort()).toEqual(Object.keys(vaultWithDecoy).sort());

    // Identical ciphertext lengths (both padded to fixed VAULT_SLOT_PADDED_BYTES before AES-GCM)
    expect(vaultNoDecoy.ciphertext.length).toBe(vaultWithDecoy.ciphertext.length);
    expect(vaultNoDecoy.decoyCiphertext?.length).toBe(vaultWithDecoy.decoyCiphertext?.length);
    expect(vaultNoDecoy.ciphertext.length).toBe(vaultNoDecoy.decoyCiphertext?.length);
    expect(vaultNoDecoy.salt.length).toBe(vaultWithDecoy.salt.length);
    expect(vaultNoDecoy.decoySalt?.length).toBe(vaultWithDecoy.decoySalt?.length);
    expect(vaultNoDecoy.iv.length).toBe(vaultWithDecoy.iv.length);
    expect(vaultNoDecoy.decoyIv?.length).toBe(vaultWithDecoy.decoyIv?.length);
  });
});
