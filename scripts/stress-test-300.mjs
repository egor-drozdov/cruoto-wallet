import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const tmpBundlePath = path.join(__dirname, `.cruoto-stress-bundle-${process.pid}-${Date.now()}.mjs`);

async function loadCoreModules() {
  await esbuild.build({
    stdin: {
      contents: `
        export * as cryptoCore from './src/services/cryptoCore.ts';
        export * as blockchainRpc from './src/services/blockchainRpc.ts';
        export * as brand from './src/config/brand.ts';
      `,
      resolveDir: projectRoot,
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    packages: 'external',
    outfile: tmpBundlePath,
  });

  return import(pathToFileURL(tmpBundlePath).href);
}

const results = {
  passed: 0,
  failed: 0,
  categories: new Map(),
  failures: [],
};

async function runAssertion(category, name, fn) {
  if (!results.categories.has(category)) {
    results.categories.set(category, { passed: 0, failed: 0 });
  }
  const cat = results.categories.get(category);
  try {
    await fn();
    results.passed += 1;
    cat.passed += 1;
  } catch (err) {
    results.failed += 1;
    cat.failed += 1;
    results.failures.push({
      category,
      name,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

async function main() {
  const totalStart = performance.now();
  const { cryptoCore, blockchainRpc, brand } = await loadCoreModules();

  const {
    createNewMnemonic,
    isValidMnemonicPhrase,
    deriveMultiChainAccount,
    buildEncryptedVault,
    unlockVaultWithPin,
    exportCruotoKeyfile,
    importCruotoKeyfile,
    generateTotpSecret,
    computeTotpCode,
    detectCexDepositAddress,
    detectCrossChainMismatch,
    checkPhishingDomain,
  } = cryptoCore;

  const {
    DEFAULT_TOKENS,
    computeMultiDexQuotes,
    generateAnchoredOhlc,
  } = blockchainRpc;

  const { BRAND_CONFIG } = brand;

  // =========================================================================
  // 1. 50+x BIP-39 12-word & 24-word mnemonic generation + validation
  // =========================================================================
  const CAT_BIP39 = '1. BIP-39 Mnemonic Gen & Validation';
  const generated12 = [];
  const generated24 = [];

  for (let i = 0; i < 20; i++) {
    await runAssertion(CAT_BIP39, `12-word mnemonic generation & validation #${i + 1}`, () => {
      const m = createNewMnemonic(12);
      const words = m.trim().split(/\s+/);
      assert.equal(words.length, 12, `Expected 12 words, got ${words.length}`);
      assert.equal(isValidMnemonicPhrase(m), true, 'Generated 12-word mnemonic failed validation');
      generated12.push(m);
    });
  }

  for (let i = 0; i < 20; i++) {
    await runAssertion(CAT_BIP39, `24-word mnemonic generation & validation #${i + 1}`, () => {
      const m = createNewMnemonic(24);
      const words = m.trim().split(/\s+/);
      assert.equal(words.length, 24, `Expected 24 words, got ${words.length}`);
      assert.equal(isValidMnemonicPhrase(m), true, 'Generated 24-word mnemonic failed validation');
      generated24.push(m);
    });
  }

  const invalidPhrases = [
    '',
    '   \t\n  ',
    'abandon abandon abandon',
    'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon', // 11 words
    'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about extra', // 13 words
    'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon', // 15 words
    'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon', // 18 words
    'notaword notaword notaword notaword notaword notaword notaword notaword notaword notaword notaword notaword',
    'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon zoo', // bad 12-word checksum
    `${generated24[0].split(' ').slice(0, 23).join(' ')} ${generated24[0].split(' ')[23] === 'abandon' ? 'zoo' : 'abandon'}`, // bad 24-word checksum
  ];

  for (let i = 0; i < invalidPhrases.length; i++) {
    await runAssertion(CAT_BIP39, `Reject invalid mnemonic phrase #${i + 1}`, () => {
      assert.equal(isValidMnemonicPhrase(invalidPhrases[i]), false);
    });
  }

  await runAssertion(CAT_BIP39, 'Accept uppercase & extra whitespace valid 12-word phrase', () => {
    const messy = `  ${generated12[0].toUpperCase().replace(/ /g, '   ')}  `;
    assert.equal(isValidMnemonicPhrase(messy), true);
  });

  await runAssertion(CAT_BIP39, 'Uniqueness across generated 12-word & 24-word mnemonics', () => {
    const unique12 = new Set(generated12);
    const unique24 = new Set(generated24);
    assert.equal(unique12.size, generated12.length);
    assert.equal(unique24.size, generated24.length);
  });

  // =========================================================================
  // 2. 40+x AES-256-GCM buildEncryptedVault + unlockVaultWithPin
  // =========================================================================
  const CAT_VAULT = '2. AES-256-GCM Vault (Primary/Decoy/Wrong PIN)';
  const vaultCount = 12;

  for (let i = 0; i < vaultCount; i++) {
    const primaryMnemonic = i % 2 === 0 ? generated12[i] : generated24[i];
    const primaryPin = `${1000 + i * 73}`;
    const decoyPin = `${9000 - i * 41}`;
    const wrongPin = `${5555 + i * 19}`;

    const vault = await buildEncryptedVault(primaryMnemonic, primaryPin, decoyPin);

    await runAssertion(CAT_VAULT, `Vault #${i + 1}: unlock with Primary PIN`, async () => {
      const unlocked = await unlockVaultWithPin(vault, primaryPin);
      assert.ok(unlocked !== null, 'Primary PIN failed to unlock vault');
      assert.equal(unlocked.isDecoy, false);
      assert.equal(unlocked.mnemonic, primaryMnemonic);
    });

    await runAssertion(CAT_VAULT, `Vault #${i + 1}: unlock with Decoy PIN`, async () => {
      const unlocked = await unlockVaultWithPin(vault, decoyPin);
      assert.ok(unlocked !== null, 'Decoy PIN failed to unlock vault');
      assert.equal(unlocked.isDecoy, true);
      assert.equal(isValidMnemonicPhrase(unlocked.mnemonic), true);
    });

    await runAssertion(CAT_VAULT, `Vault #${i + 1}: Primary vs Decoy mnemonics never collide`, async () => {
      const decoyUnlocked = await unlockVaultWithPin(vault, decoyPin);
      assert.ok(decoyUnlocked !== null);
      assert.notEqual(decoyUnlocked.mnemonic, primaryMnemonic);
    });

    await runAssertion(CAT_VAULT, `Vault #${i + 1}: wrong PIN rejected`, async () => {
      const unlocked = await unlockVaultWithPin(vault, wrongPin);
      assert.equal(unlocked, null);
    });
  }

  await runAssertion(CAT_VAULT, 'Vault without decoyPin omits decoy ciphertext and rejects other PIN', async () => {
    const m = generated12[15];
    const vault = await buildEncryptedVault(m, '2468');
    assert.equal(vault.decoyCiphertext, undefined);
    const ok = await unlockVaultWithPin(vault, '2468');
    const bad = await unlockVaultWithPin(vault, '1357');
    assert.equal(ok?.mnemonic, m);
    assert.equal(ok?.isDecoy, false);
    assert.equal(bad, null);
  });

  await runAssertion(CAT_VAULT, 'Vault with decoyPin === primaryPin ignores decoy branch', async () => {
    const m = generated12[16];
    const vault = await buildEncryptedVault(m, '7777', '7777');
    assert.equal(vault.decoyCiphertext, undefined);
    const ok = await unlockVaultWithPin(vault, '7777');
    assert.equal(ok?.mnemonic, m);
    assert.equal(ok?.isDecoy, false);
  });

  // =========================================================================
  // 3. 30+x .cruoto keyfile exportCruotoKeyfile + importCruotoKeyfile
  // =========================================================================
  const CAT_KEYFILE = '3. .cruoto Encrypted Keyfile Export/Import';
  const keyfileCount = 12;

  for (let i = 0; i < keyfileCount; i++) {
    const mnemonic = i % 2 === 0 ? generated12[i] : generated24[i];
    const password = `Cruoto-Pass-#${i}-${i * 31}`;
    const wrongPassword = `Wrong-Pass-#${i}-${i * 37}`;
    const keyfileJson = await exportCruotoKeyfile(mnemonic, password);

    await runAssertion(CAT_KEYFILE, `Keyfile #${i + 1}: valid CRUOTO_ENCRYPTED_KEYFILE_V1 schema`, () => {
      const parsed = JSON.parse(keyfileJson);
      assert.equal(parsed.format, 'CRUOTO_ENCRYPTED_KEYFILE_V1');
      assert.equal(parsed.cipher, 'AES-256-GCM');
      assert.equal(parsed.kdf, 'PBKDF2-SHA256');
      assert.ok(typeof parsed.salt === 'string' && parsed.salt.length > 0);
      assert.ok(typeof parsed.iv === 'string' && parsed.iv.length > 0);
      assert.ok(typeof parsed.ciphertext === 'string' && parsed.ciphertext.length > 0);
    });

    await runAssertion(CAT_KEYFILE, `Keyfile #${i + 1}: import with valid password`, async () => {
      const recovered = await importCruotoKeyfile(keyfileJson, password);
      assert.equal(recovered, mnemonic);
    });

    await runAssertion(CAT_KEYFILE, `Keyfile #${i + 1}: reject wrong password`, async () => {
      const recovered = await importCruotoKeyfile(keyfileJson, wrongPassword);
      assert.equal(recovered, null);
    });
  }

  await runAssertion(CAT_KEYFILE, 'Reject keyfile with wrong format header', async () => {
    const kf = JSON.parse(await exportCruotoKeyfile(generated12[0], 'secret-123'));
    kf.format = 'OTHER_FORMAT_V1';
    assert.equal(await importCruotoKeyfile(JSON.stringify(kf), 'secret-123'), null);
  });

  await runAssertion(CAT_KEYFILE, 'Reject malformed JSON keyfile', async () => {
    assert.equal(await importCruotoKeyfile('{not-valid-json', 'secret-123'), null);
  });

  await runAssertion(CAT_KEYFILE, 'Reject tampered ciphertext in keyfile', async () => {
    const kf = JSON.parse(await exportCruotoKeyfile(generated12[1], 'secret-456'));
    kf.ciphertext = `A${kf.ciphertext.slice(1)}`;
    assert.equal(await importCruotoKeyfile(JSON.stringify(kf), 'secret-456'), null);
  });

  // =========================================================================
  // 4. 30+x deriveMultiChainAccount (TON W5 UQ... + EVM 0x... determinism & distinct indices)
  // =========================================================================
  const CAT_DERIVE = '4. Multi-Chain Derivation (TON W5 + EVM BIP-44)';
  const derivedSamples = [
    { mnemonic: generated12[0], indices: [0, 1, 2, 3, 4, 5] },
    { mnemonic: generated24[0], indices: [0, 1, 2, 3, 4, 5] },
    { mnemonic: generated12[1], indices: [0, 1, 2] },
  ];

  for (let s = 0; s < derivedSamples.length; s++) {
    const { mnemonic, indices } = derivedSamples[s];
    const seenTon = new Set();
    const seenEvm = new Set();

    for (const idx of indices) {
      const acc1 = await deriveMultiChainAccount(mnemonic, idx, `Account ${idx}`, idx === 99);
      const acc2 = await deriveMultiChainAccount(mnemonic, idx, `Account ${idx}`, idx === 99);

      await runAssertion(CAT_DERIVE, `Sample #${s + 1} idx ${idx}: TON W5 UQ... & EVM 0x... format`, () => {
        assert.match(acc1.tonAddress, /^UQ[A-Za-z0-9_-]{46}$/, `Invalid TON W5 address: ${acc1.tonAddress}`);
        assert.match(acc1.evmAddress, /^0x[a-fA-F0-9]{40}$/, `Invalid EVM address: ${acc1.evmAddress}`);
        assert.equal(acc1.index, idx);
        assert.equal(acc1.name, `Account ${idx}`);
        assert.equal(acc1.isDecoy, false);
      });

      await runAssertion(CAT_DERIVE, `Sample #${s + 1} idx ${idx}: deterministic re-derivation`, () => {
        assert.equal(acc1.tonAddress, acc2.tonAddress);
        assert.equal(acc1.evmAddress, acc2.evmAddress);
      });

      seenTon.add(acc1.tonAddress);
      seenEvm.add(acc1.evmAddress);
    }

    await runAssertion(CAT_DERIVE, `Sample #${s + 1}: all sub-account TON addresses distinct`, () => {
      assert.equal(seenTon.size, indices.length);
    });

    await runAssertion(CAT_DERIVE, `Sample #${s + 1}: all sub-account EVM addresses distinct`, () => {
      assert.equal(seenEvm.size, indices.length);
    });
  }

  await runAssertion(CAT_DERIVE, 'Distinct mnemonics yield distinct TON & EVM addresses at index 0', async () => {
    const a = await deriveMultiChainAccount(generated12[2], 0, 'A');
    const b = await deriveMultiChainAccount(generated12[3], 0, 'B');
    assert.notEqual(a.tonAddress, b.tonAddress);
    assert.notEqual(a.evmAddress, b.evmAddress);
  });

  await runAssertion(CAT_DERIVE, 'isDecoy flag preserved on derived account', async () => {
    const decoyAcc = await deriveMultiChainAccount(generated12[4], 0, 'Decoy', true);
    assert.equal(decoyAcc.isDecoy, true);
  });

  // =========================================================================
  // 5. 60+x Security Guards (CEX, Cross-Chain, Phishing, TOTP)
  // =========================================================================
  const CAT_GUARDS = '5. Security Guards (CEX / Cross-Chain / Phishing / TOTP)';

  // 5a. detectCexDepositAddress: all 7 CEXes (EQ + UQ) + heuristic + non-CEX
  const cexCases = [
    ['EQD5vcDeNdRN4DXE3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'Bybit'],
    ['UQD5vcDeNdRN4DXE3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'Bybit'],
    ['EQBynBO23ywHy_Cg3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'OKX'],
    ['UQBynBO23ywHy_Cg3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'OKX'],
    ['EQC_1YoM8RBixN953Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'Binance'],
    ['UQC_1YoM8RBixN953Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'Binance'],
    ['EQA2kCVNwVsil2EM3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'KuCoin'],
    ['UQA2kCVNwVsil2EM3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'KuCoin'],
    ['EQBX63RAdgKonDn33Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'MEXC'],
    ['UQBX63RAdgKonDn33Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'MEXC'],
    ['EQChs2G4L4o3jH2q3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'Gate.io'],
    ['UQChs2G4L4o3jH2q3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'Gate.io'],
    ['EQDk2v9J3bK9mP1w3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'HTX'],
    ['UQDk2v9J3bK9mP1w3Lq5s0f5k1X2Y3Z4a5b6c7d8e9f0g1h2', 'HTX'],
    ['ton://transfer/UQ123?memo=binance-deposit', 'Centralized Exchange (CEX)'],
  ];

  for (const [addr, expectedExchange] of cexCases) {
    await runAssertion(CAT_GUARDS, `CEX guard detects ${expectedExchange} (${addr.slice(0, 12)})`, () => {
      assert.equal(detectCexDepositAddress(addr), expectedExchange);
    });
  }

  const nonCexCases = [
    'UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ',
    '0x000000000000000000000000000000000000dEaD',
    'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs',
    'alice.ton',
    '',
  ];
  for (let i = 0; i < nonCexCases.length; i++) {
    await runAssertion(CAT_GUARDS, `CEX guard ignores non-CEX address #${i + 1}`, () => {
      assert.equal(detectCexDepositAddress(nonCexCases[i]), null);
    });
  }

  // 5b. detectCrossChainMismatch
  const validTonEq = 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
  const validTonUq = 'UQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJKZ';
  const validTonKq = 'kQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
  const validTon0q = '0QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
  const validEvm = '0x71C7656EC7ab88b098defB751B7401B5f6d8976F';

  const mismatchShouldBlock = [
    [validEvm, 'TON'],
    [validTonEq, 'ETHEREUM'],
    [validTonUq, 'ETHEREUM'],
    [validTonEq, 'BASE'],
    [validTonKq, 'BASE'],
    [validTonUq, 'ARBITRUM'],
    [validTon0q, 'ARBITRUM'],
  ];
  for (const [addr, chain] of mismatchShouldBlock) {
    await runAssertion(CAT_GUARDS, `Cross-chain mismatch blocks ${addr.slice(0, 6)} on ${chain}`, () => {
      const msg = detectCrossChainMismatch(addr, chain);
      assert.ok(typeof msg === 'string' && msg.includes('Cross-Chain Mismatch Blocked'));
    });
  }

  const mismatchShouldAllow = [
    [validTonEq, 'TON'],
    [validTonUq, 'TON'],
    [validEvm, 'ETHEREUM'],
    [validEvm, 'BASE'],
    [validEvm, 'ARBITRUM'],
    ['durov.ton', 'TON'],
    ['durov.ton', 'ETHEREUM'],
    ['vitalik.eth', 'TON'],
    ['vitalik.eth', 'BASE'],
    ['', 'TON'],
  ];
  for (const [addr, chain] of mismatchShouldAllow) {
    await runAssertion(CAT_GUARDS, `Cross-chain guard allows ${addr || '<empty>'} on ${chain}`, () => {
      assert.equal(detectCrossChainMismatch(addr, chain), null);
    });
  }

  // 5c. checkPhishingDomain (phishing + typosquatting + legit)
  const phishingInputs = [
    'ton-airdrop-claim.xyz',
    'https://ton-airdrop-claim.xyz/claim',
    'claim.stonfi-bonus.org',
    'fragment-stars-free.com',
    'uniswap-v4-claim.io',
    'aave-rewards-drop.net',
    'telegram-premium-gift.xyz',
    'cruoto-airdrop.com',
    'https://ston-fi.app',
    'https://fragrnent.com/stars',
    'https://fragement.org',
    'https://un1swap.exchange',
    'https://tonkeeper-claim.org',
    'https://cru0to.wallet.io',
  ];
  for (const domain of phishingInputs) {
    await runAssertion(CAT_GUARDS, `Phishing guard blocks ${domain}`, () => {
      const res = checkPhishingDomain(domain);
      assert.equal(res.isPhishing, true);
      assert.ok(typeof res.reason === 'string' && res.reason.length > 0);
    });
  }

  const legitDomains = [
    'https://fragment.com',
    'https://getgems.io',
    'https://app.ston.fi',
    'https://dedust.io',
    'https://dns.ton.org',
    'https://app.uniswap.org',
    'https://app.aave.com',
    'https://lido.fi',
    'https://tonstakers.com',
    'https://cruoto.app',
    '',
  ];
  for (const domain of legitDomains) {
    await runAssertion(CAT_GUARDS, `Phishing guard allows legit domain ${domain || '<empty>'}`, () => {
      const res = checkPhishingDomain(domain);
      assert.equal(res.isPhishing, false);
    });
  }

  // 5d. computeTotpCode (6-digit numeric format + secret generation)
  for (let i = 0; i < 12; i++) {
    await runAssertion(CAT_GUARDS, `TOTP generation & 6-digit numeric format #${i + 1}`, async () => {
      const secret = generateTotpSecret(16);
      assert.match(secret, /^[A-Z2-7]{16}$/);
      const code1 = await computeTotpCode(secret, 30);
      const code2 = await computeTotpCode(secret, 30);
      assert.match(code1, /^\d{6}$/, `Expected 6-digit TOTP code, got ${code1}`);
      assert.equal(code1, code2, 'TOTP should be deterministic within same window');
    });
  }

  // =========================================================================
  // 6. 90+x computeMultiDexQuotes & generateAnchoredOhlc
  // =========================================================================
  const CAT_DEX_OHLC = '6. Multi-DEX Quotes & Anchored OHLC';

  const tokenById = Object.fromEntries(DEFAULT_TOKENS.map((t) => [t.id, t]));
  // Add an Ethereum mainnet USDC token so we also test ETHEREUM same-chain EVM quotes alongside BASE
  const usdcEthMainnet = {
    id: 'usdc-eth',
    symbol: 'USDC',
    name: 'USD Coin (Ethereum)',
    chain: 'ETHEREUM',
    contractAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    decimals: 6,
    balance: 0,
    priceUsd: 1.0,
    change24h: 0.0,
    verified: true,
    logoColor: '#2775CA',
  };

  const feeTiers = [
    { id: 'STARTER', pct: BRAND_CONFIG.FEE_TIERS.STARTER.swapFeePct, expectedPct: 0.5 },
    { id: 'SILVER', pct: BRAND_CONFIG.FEE_TIERS.SILVER.swapFeePct, expectedPct: 0.25 },
    { id: 'VIP_GOLD', pct: BRAND_CONFIG.FEE_TIERS.VIP_GOLD.swapFeePct, expectedPct: 0.0 },
  ];

  for (const tier of feeTiers) {
    await runAssertion(CAT_DEX_OHLC, `Tier ${tier.id} fee percentage === ${tier.expectedPct}%`, () => {
      assert.equal(tier.pct, tier.expectedPct);
    });
  }

  const dexPairs = [
    // TON pairs
    { label: 'TON->USDT (TON)', from: tokenById['ton-native'], to: tokenById['usdt-ton'], kind: 'TON', amounts: [10, 500] },
    { label: 'TON->CRU (TON)', from: tokenById['ton-native'], to: tokenById['cru-ton'], kind: 'TON', amounts: [25, 1000] },
    { label: 'USDT->NOT (TON)', from: tokenById['usdt-ton'], to: tokenById['not-ton'], kind: 'TON', amounts: [100] },
    // EVM same-chain pairs
    { label: 'ETH->USDC (BASE)', from: tokenById['eth-base'], to: tokenById['usdc-base'], kind: 'EVM', amounts: [0.5, 5] },
    { label: 'USDC->ETH (BASE)', from: tokenById['usdc-base'], to: tokenById['eth-base'], kind: 'EVM', amounts: [1000] },
    { label: 'WBTC->USDC (ETHEREUM)', from: tokenById['btc-wrapped'], to: usdcEthMainnet, kind: 'EVM', amounts: [0.25, 2] },
    // Cross-chain pairs
    { label: 'TON->ETH (Cross)', from: tokenById['ton-native'], to: tokenById['eth-base'], kind: 'CROSS', amounts: [100, 1000] },
    { label: 'ARB->USDC (Cross)', from: tokenById['arb-eth'], to: tokenById['usdc-base'], kind: 'CROSS', amounts: [250] },
    { label: 'USDT(TON)->WBTC(ETH) (Cross)', from: tokenById['usdt-ton'], to: tokenById['btc-wrapped'], kind: 'CROSS', amounts: [5000] },
  ];

  for (const pair of dexPairs) {
    for (const amountIn of pair.amounts) {
      const bestByTier = {};
      for (const tier of feeTiers) {
        const quotes = computeMultiDexQuotes(pair.from, pair.to, amountIn, tier.pct);
        bestByTier[tier.id] = quotes[0]?.usdOut ?? 0;

        await runAssertion(CAT_DEX_OHLC, `${pair.label} amt=${amountIn} [${tier.id}]: route count & feeRecipient`, () => {
          const expectedCount = pair.kind === 'CROSS' ? 3 : 4;
          assert.equal(quotes.length, expectedCount);
          const expectedRecipient = pair.from.chain === 'TON' ? BRAND_CONFIG.FEE_RECIPIENT_TON : BRAND_CONFIG.FEE_RECIPIENT_EVM;
          for (const q of quotes) {
            assert.equal(q.feeRecipientParam, expectedRecipient);
            assert.ok(q.amountOut > 0 && Number.isFinite(q.amountOut));
            assert.ok(q.usdOut > 0 && Number.isFinite(q.usdOut));
          }
        });

        await runAssertion(CAT_DEX_OHLC, `${pair.label} amt=${amountIn} [${tier.id}]: sorted desc & best flag & savingsUsd`, () => {
          assert.equal(quotes[0].isBest, true);
          for (let i = 1; i < quotes.length; i++) {
            assert.equal(quotes[i].isBest, false);
            assert.ok(quotes[i - 1].usdOut >= quotes[i].usdOut);
          }
          const expectedSavings = Math.max(0, quotes[0].usdOut - quotes[quotes.length - 1].usdOut);
          assert.ok(Math.abs(quotes[0].savingsUsd - expectedSavings) < 1e-9);
        });
      }

      await runAssertion(CAT_DEX_OHLC, `${pair.label} amt=${amountIn}: VIP_GOLD > SILVER > STARTER output`, () => {
        assert.ok(bestByTier.VIP_GOLD > bestByTier.SILVER);
        assert.ok(bestByTier.SILVER > bestByTier.STARTER);
      });
    }
  }

  await runAssertion(CAT_DEX_OHLC, 'computeMultiDexQuotes returns [] for zero or negative amountIn', () => {
    assert.deepEqual(computeMultiDexQuotes(tokenById['ton-native'], tokenById['usdt-ton'], 0, 0.5), []);
    assert.deepEqual(computeMultiDexQuotes(tokenById['ton-native'], tokenById['usdt-ton'], -10, 0.5), []);
  });

  // generateAnchoredOhlc across all 6 timeframes & multiple tokens/prices
  const timeframes = ['24H', '1W', '1M', '3M', '6M', '1Y'];
  const priceSamples = [
    { symbol: 'TON', price: 5.42, change: 3.84 },
    { symbol: 'CRU', price: 0.052, change: 11.4 },
    { symbol: 'ETH', price: 3320.5, change: -2.15 },
    { symbol: 'WBTC', price: 94250.0, change: 1.72 },
    { symbol: 'NOT', price: 0.0086, change: -4.6 },
  ];

  for (const sample of priceSamples) {
    for (const tf of timeframes) {
      const candles = generateAnchoredOhlc(sample.price, sample.change, tf);

      await runAssertion(CAT_DEX_OHLC, `OHLC ${sample.symbol} [${tf}]: 28 candles & final close === currentPrice`, () => {
        assert.equal(candles.length, 28);
        assert.equal(candles[candles.length - 1].close, sample.price);
      });

      await runAssertion(CAT_DEX_OHLC, `OHLC ${sample.symbol} [${tf}]: all candles high >= low & OHLC bounds`, () => {
        for (const c of candles) {
          assert.ok(Number.isFinite(c.open) && c.open > 0);
          assert.ok(Number.isFinite(c.high) && c.high > 0);
          assert.ok(Number.isFinite(c.low) && c.low > 0);
          assert.ok(Number.isFinite(c.close) && c.close > 0);
          assert.ok(c.high >= c.low, `high (${c.high}) < low (${c.low})`);
          assert.ok(c.high >= Math.max(c.open, c.close));
          assert.ok(c.low <= Math.min(c.open, c.close));
        }
      });
    }
  }

  await runAssertion(CAT_DEX_OHLC, 'OHLC generator is deterministic for identical arguments', () => {
    const a = generateAnchoredOhlc(5.42, 3.84, '1M');
    const b = generateAnchoredOhlc(5.42, 3.84, '1M');
    assert.deepEqual(a, b);
  });

  // =========================================================================
  // Summary Report
  // =========================================================================
  const totalElapsedMs = Math.round(performance.now() - totalStart);
  const totalRun = results.passed + results.failed;

  console.log('\n============================================================');
  console.log('CRUOTO WALLET — AUTOMATED STRESS TEST REPORT');
  console.log('============================================================');
  for (const [cat, stats] of results.categories.entries()) {
    const status = stats.failed === 0 ? 'PASS' : 'FAIL';
    console.log(`[${status}] ${cat}: ${stats.passed} passed, ${stats.failed} failed`);
  }
  console.log('------------------------------------------------------------');
  console.log(`TOTAL ASSERTIONS : ${totalRun}`);
  console.log(`PASSED           : ${results.passed}`);
  console.log(`FAILED           : ${results.failed}`);
  console.log(`RUNTIME          : ${totalElapsedMs} ms (${(totalElapsedMs / 1000).toFixed(2)} s)`);
  console.log('============================================================\n');

  if (results.failures.length > 0) {
    console.error('FAILURES:');
    for (const f of results.failures) {
      console.error(`- [${f.category}] ${f.name}: ${f.error}`);
    }
    process.exitCode = 1;
  }

  assert.ok(totalRun >= 300, `Expected >= 300 assertions, ran ${totalRun}`);
}

try {
  await main();
} finally {
  if (fs.existsSync(tmpBundlePath)) {
    fs.unlinkSync(tmpBundlePath);
  }
}
