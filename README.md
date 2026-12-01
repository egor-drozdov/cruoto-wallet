# Cruoto Wallet ($CRU)

100% self-custodial, zero-backend multi-chain Web3 wallet built for **Telegram Mini App** and **Offline PWA**.
Supports **TON (`WalletContractV5R1` / W5)**, **EVM** (Ethereum, Base, Arbitrum, BNB Chain, Polygon), **TRON** and **Bitcoin** (native SegWit) from a single BIP-39 recovery phrase. Interface languages: English, Russian, Ukrainian, Spanish, German, French, Thai.

- **Live Web App (GitHub Pages):** https://egor-drozdov.github.io/cruoto-wallet/
- **GitHub Repository:** https://github.com/egor-drozdov/cruoto-wallet
- **AI Assistant Context:** see [CLAUDE.md](./CLAUDE.md) and [AGENTS.md](./AGENTS.md)

## Quick Start

```bash
npm install
npm run dev      # Start local dev server
npm run build    # Type-check (tsc -b) and production bundle
npm test         # Run unit tests (Vitest): crypto, key derivation, send builders, tiers, translations
npm run legal    # Rebuild legal documents (Markdown, web pages, PDF) from src/legal/*.json
```

## Environment Variables

Create a `.env.local` file (never committed — excluded via `.gitignore`):

| Variable | Description | Default |
|---|---|---|
| `VITE_FEE_RECIPIENT_TON` | Mainnet TON address for optional DEX routing fees | `null` (0 bps safe default) |
| `VITE_FEE_RECIPIENT_EVM` | Mainnet EVM address for optional DEX routing fees | `null` (0 bps safe default) |
| `VITE_CRU_JETTON_MASTER` | Deployed `$CRU` TEP-74 Jetton Master address | `null` (Pre-Launch mode) |
| `VITE_GITHUB_REPO_URL` | Repository URL shown in Settings | `https://github.com/egor-drozdov/cruoto-wallet` |
| `VITE_TELEGRAM_BOT_USERNAME` | Bot username for referral links & QR | `CruotoWalletBot` |
| `VITE_LEGAL_PUBLISHER` / `VITE_LEGAL_CONTACT` / `VITE_LEGAL_COUNTRY` | Publisher details inserted into the legal documents | empty (documents show `[TO BE COMPLETED]`) |
| `VITE_LEGAL_REVIEWED` | Set to `true` only after a lawyer reviewed `src/legal/*.json` | `false` (documents show a draft banner) |

> **Production Safety:** Burn/zero addresses (`0x000...dEaD`, `EQAAA...`) are rejected automatically; unconfigured fee recipients safely default to `0 bps`.

## Security Model

### What is encrypted & where it lives
- **Local Vault (`localStorage` key `cruoto_vault_v1`):** Your BIP-39 mnemonic is encrypted client-side with **AES-256-GCM** using a key derived via **PBKDF2-SHA256** (`600,000` iterations on v2 vaults; legacy v1 vaults with `120,000` iterations remain readable).
- **Indistinguishable Decoy Slot:** Both primary and decoy slots are padded to identical fixed length (`320` bytes) and decrypted in parallel on every unlock attempt so neither storage size nor timing reveals whether a Decoy PIN/password is configured.
- **Brute-Force Guard (`cruoto_pin_guard_v1`):** Failed attempts and exponential lockouts (30s → 2m → 10m → 1h) persist in `localStorage` across page reloads.
- **Zero Backend:** No analytics, no trackers, no third-party font CDNs (Plus Jakarta Sans is self-hosted in `public/fonts/`), and Telegram SDK loads only inside Telegram WebView.

### What is NOT protected
- **Offline brute-force on stolen `localStorage`:** Anyone who extracts `cruoto_vault_v1` from a compromised device or XSS can attempt offline cracking against PBKDF2. **Always use a strong password (8+ mixed characters)** rather than a short numeric PIN.
- **Public RPC privacy:** Public TON/EVM RPC nodes and CoinGecko/STON.fi/GoPlus APIs observe your IP address and queried public wallet addresses directly from your browser.
- **Unencrypted metadata:** Settings, watch-only labels, transaction history cache, and address book contacts are stored unencrypted in `localStorage`.

## Folder Structure

```text
├── public/
│   ├── fonts/                 # Self-hosted Plus Jakarta Sans woff2 (400–800)
│   ├── manifest.json          # PWA manifest
│   └── sw.js                  # Versioned Service Worker (network-first HTML, cache-first assets)
├── src/
│   ├── components/
│   │   ├── modals/            # Modular bottom sheets (Send, Receive, Fragment, Gift, Split, MultiSend, Analytics, Explorer, dApp)
│   │   ├── Header.tsx
│   │   ├── WalletTab.tsx
│   │   ├── SwapTab.tsx
│   │   ├── EarnTab.tsx
│   │   ├── BonusesTab.tsx
│   │   ├── LegalShieldModal.tsx
│   │   ├── SettingsModal.tsx
│   │   └── ChartsAndPaperTrading.tsx
│   ├── config/brand.ts        # Brand, fee tiers, and canonical RPC pools
│   ├── context/WalletContext.tsx
│   ├── hooks/                 # usePersistedState, useVault, usePortfolio, useTransactions
│   ├── i18n/                  # en.ts dictionary & t() helper (ready for ru.ts)
│   ├── services/
│   │   ├── rpc/               # Modular TON, EVM, Prices, Security (GoPlus), shared timeout/failover
│   │   ├── cryptoCore.ts      # AES-256-GCM vault, PBKDF2, derivation, guards
│   │   ├── cryptoCore.test.ts # Vitest cryptographic & migration tests
│   │   ├── txEngine.ts        # TON W5 & viem EVM native broadcaster
│   │   └── soundAndExport.ts  # Web Audio sound, CSV/PDF export, PnL PNG card
│   └── utils/format.ts        # Neutral 0.0% formatting & middle truncation
├── docs/                      # Architecture, launch guide, design brief, user guide PDF
├── design/                    # Reference HTML design screens
└── scripts/                   # Prod config check, PDF generator, stress test
```

## Deployment (GitHub Pages)

The repository includes a GitHub Actions workflow in `.github/workflows/` that builds with `npm run build` (`base: './'`) and publishes `dist/` to GitHub Pages.
1. Push to `main` (never commit `dist/`, `node_modules/`, `.env*`, or `*.tsbuildinfo`).
2. Configure repository secrets/variables (`VITE_FEE_RECIPIENT_TON`, `VITE_FEE_RECIPIENT_EVM`, `VITE_TELEGRAM_BOT_USERNAME`) in GitHub Settings → Actions → Variables.
3. Enable GitHub Pages → Source: **GitHub Actions**.

## Beta features (off by default)

Sending **tokens** (USDT, USDC, jettons, ERC-20/TRC-20) and sending on **TRON** and **Bitcoin** is implemented but switched off until you enable it in Settings, Beta features. It is covered by offline tests but has not been proven with real funds. Real swaps between TON assets (via the STON.fi SDK) are also behind a Beta switch; without it swaps are a preview. Cross-chain swaps are marked "soon" and gasless USDT is not implemented.

## Legal documents

`src/legal/en.json` and `ru.json` are the single source for the Terms, Privacy Policy, Risk Disclosure, $CRU Token Notice, Security and Architecture, and the MIT license. `npm run legal` generates Markdown (`docs/legal/`), web pages and PDFs (`public/legal/`). They are written to state plainly that the user is fully responsible and that Cruoto never holds keys; they are published for transparency and are not legal advice.
