# Cruoto Wallet ($CRU) — AI Assistant Context (`CLAUDE.md` / `AGENTS.md`)

This document provides complete, up-to-date architectural and product context for any AI assistant (Claude Code, Cursor, Gemini, Codex, ChatGPT) working inside `/Users/Yegor/Documents/cruoto`.

## 1. Live Deployment & Repository
- **Production Website (GitHub Pages):** https://egor-drozdov.github.io/cruoto-wallet/
- **GitHub Repository:** https://github.com/egor-drozdov/cruoto-wallet (`main` branch, auto-deployed via `.github/workflows/deploy.yml`)
- **Local Project Folder:** `/Users/Yegor/Documents/cruoto`
- **Version:** `1.1.0` (`package.json`, injected via `__APP_VERSION__` in `vite.config.ts`)

## 2. Tech Stack & Commands
- **Stack:** Vite 6, React 19, TypeScript 5.7, Tailwind CSS 3.4, `@ton/ton` (`WalletContractV5R1` / W5 Gasless), `viem` (Ethereum, Base, Arbitrum), `@scure/bip39`, `lucide-react`, `qrcode.react`, `vitest`.
- **Commands:**
  - `npm run dev` — start local dev server
  - `npm run build` — run `tsc -b && vite build` (must pass with 0 errors)
  - `npm test` — run `vitest run` (`src/services/cryptoCore.test.ts`, 5 unit tests)

## 3. What Was Implemented (Current State v1.1.0)
1. **Reference Visual Design System (`design/Cruoto-Wallet-Design.html`):**
   - Light theme is default (`#ffffff` bg, `#f5f5f7` cards, `#c8f03c` electric lime accent, `#5b3f95` deep purple keypad & charts).
   - 5 themes supported via CSS variables in `src/index.css` (`light`, `dark`, `auto`, `vip-gold`, `vip-neon`), all hardened for WCAG AA contrast (≥ 4.5:1 on `--tx2` and status badges).
   - Self-hosted `Plus Jakarta Sans` woff2 fonts (`400`–`800`) in `public/fonts/` — zero external Google Fonts requests.
   - Desktop responsive phone frame (`430px` rounded card on `>768px`, plus right-side Telegram QR widget on `>1100px`).
2. **Bilingual Interface (`EN / RU`):**
   - Zero-dependency dictionary in `src/i18n/en.ts`, `src/i18n/ru.ts`, and `src/i18n/index.ts` (`t('key')`).
   - Reactive `locale` / `setLocale` in `WalletContext.tsx` (persisted in `cruoto_settings_v1`, switchable in **Settings** and **Account Menu**).
3. **Security Hardening (Block A):**
   - **Vault Encryption (`src/services/cryptoCore.ts`):** AES-256-GCM + PBKDF2-SHA256 (`600,000` iterations for v2; backward-compatible with v1 `120,000` iterations).
   - **Indistinguishable Decoy Slot:** Primary and decoy payloads are padded to a fixed `320` bytes before encryption and both slots are decrypted in parallel on every unlock attempt to prevent size/timing side-channels.
   - **Persistent PIN/Password Guard (`src/hooks/useVault.ts`):** Stored in `localStorage` (`cruoto_pin_guard_v1`) with exponential lockout (`30s → 2m → 10m → 1h` after every 5 failed attempts). Supports Password mode (`8+` chars, recommended) and numeric PIN (`6–12` digits) with live strength meter and in-app PIN upgrade (`changeVaultPin`).
   - **Safe Clear All Data (`src/components/SettingsModal.tsx`):** Confirmation bottom sheet requiring the user to type `DELETE`, resetting React context state before `localStorage.clear()`.
   - **Service Worker (`public/sw.js`, `src/main.tsx`):** Versioned cache (`__SW_CACHE_VERSION__`), network-first for navigation/HTML, cache-first for `assets/` & `fonts/`, and user-controlled update toast (`New version available — Reload`).
   - **RPC Failover & Staleness (`src/services/rpc/*`):** 8-second timeout per node, automatic multi-node failover, 5-minute staleness indicator (`Prices stale / Network unavailable · last known`), and `Send` button lock when RPC is offline.
4. **Modular Codebase Structure (Block D):**
   - `src/components/modals/` — `SendModal.tsx`, `ReceiveModal.tsx`, `FragmentHub.tsx`, `GiftEnvelope.tsx`, `SplitBill.tsx`, `MultiSender.tsx`, `PortfolioAnalytics.tsx`, `MiniExplorer.tsx`, `DappScanner.tsx`, `index.tsx`.
   - `src/hooks/` — `usePersistedState.ts` (safe `try/catch` + `QuotaExceededError` toast), `useVault.ts`, `usePortfolio.ts`, `useTransactions.ts`.
   - `src/services/rpc/` — `shared.ts`, `ton.ts`, `evm.ts`, `prices.ts`, `security.ts` (re-exported via `src/services/blockchainRpc.ts`).
   - `src/utils/format.ts` — `formatChangePct()` (renders neutral `0.0%` when `|change| < 0.05%`) and `truncateMiddle()`.

## 4. Strict Product & Legal Rules (Never Violate)
- **No Fiat / No Custodial Features:** Never add "Buy with card", fiat on/off-ramps, bank widgets, or P2P escrow.
- **No Investment Promises:** `$CRU` is strictly a utility token for interface fee discounts (`0.50% → 0.25% → 0.00%`) and VIP themes. All Earn APYs must be labeled as historical/variable third-party metrics.
- **Mandatory Legal Shield:** The 4-checkbox Legal Shield (`src/components/LegalShieldModal.tsx`) must remain mandatory before key generation.
- **Vault Compatibility:** Never break decryption of existing `version: 1` (`120,000` iterations) or `version: 2` (`600,000` iterations) vaults.

## 5. Changes after v1.1.0 (staged branches stage-1 to stage-4)
- **Languages:** 7 (en, ru, uk, es, de, fr, th). `src/i18n/en.ts` is the key list; `src/i18n/i18n.test.ts` fails if any language misses a key or a `{placeholder}`. Add every new string to all 7 files. Legal documents are full only in en and ru; the other five have a translated summary (`src/legal/summary.json`).
- **Networks:** TON, Ethereum, Base, Arbitrum, BNB Chain, Polygon, TRON, Bitcoin. Metadata in `src/services/chains/networks.ts`, token catalogue in `src/services/chains/catalog.ts`, key derivation in `chains/derive.ts` (tested against BIP-84 and a published TRON vector), balances in `chains/balances.ts`.
- **Sending:** `src/services/txEngine.ts` (`planSend` decides live or simulated). Coins of TON/EVM are live. Tokens and TRON/Bitcoin are behind Beta switches in `BRAND_CONFIG.BETA_DEFAULTS` (persisted as `cruoto_beta_v1`). Do not switch them on by default without a real-funds test.
- **Swaps:** a preview by default. Real swaps between TON assets use the STON.fi SDK (`src/services/chains/stonfi.ts`, sent by `broadcastTonSwap`) and only run when the Beta switch `LIVE_TON_SWAPS` is on. The builder was checked read-only against mainnet (`RUN_NET_TESTS=1 npx vitest run src/services/chains/stonfi.net.test.ts`) but no real funds were swapped. EVM swaps, bridges and gasless USDT are NOT implemented.
- **Transfer status:** after a send or swap the status window opens (`src/components/modals/MiniExplorer.tsx`); `src/services/chains/status.ts` asks the network (EVM receipt, Bitcoin status, TRON tx info, TON wallet seqno plus latest tx hash) and never marks a transfer failed on a network error. `PendingTxWatcher` keeps checking pending transfers in the background. The old fake "Speed up" and "Cancel" buttons were removed because they did nothing on-chain.
- **Language helper:** `L('English phrase')` (src/i18n/index.ts) for small labels, with per-language tables in `src/i18n/phrases.*.ts`; `phrases.test.ts` fails if a phrase used in code is missing in any language.
- **Prices:** Binance public mirror (fresh quotes only), then DefiLlama, then CoinGecko; fiat rates from open.er-api.com. Never trust a ticker whose last trade is old (Toncoin trades as GRAMUSDT on Binance and the TONUSDT row is frozen).
- **Prices:** `src/services/rpc/market.ts`: CoinGecko, then Binance public mirror, then cache. FX rates come from the same CoinGecko call.
- **Tiers:** Starter, Silver (10,000), Gold (100,000), Platinum (1,000,000) in `BRAND_CONFIG.FEE_TIERS`; logic and tests in `src/services/tiers.ts`. Staking is a preview with multipliers and no yield (keep it that way: no investment promises). Quests live in `src/config/quests.ts`.
- **Legal:** `src/legal/*.json` is the single source. Run `npm run legal` after editing. Publisher details come from `VITE_LEGAL_*`. Never mark documents reviewed (`VITE_LEGAL_REVIEWED`) on the user's behalf.
- **Never show fabricated data** (for example fake leaderboards). Show "after launch" instead.
- **Bot:** `bot/worker.ts` answers /start and /help in 7 languages, stores nothing.
- **TON derivation:** `src/services/chains/tonKeys.ts`. New vaults use the documented BIP-39 + SLIP-0010 Ed25519 path m/44'/607'/{i}' (subwallet 0); vaults created before Dec 2026 keep the legacy scheme (stored in `cruoto_ton_derivation_v1`, inferred as legacy when a vault exists without it). Never change the scheme of an existing vault silently: users would lose sight of their TON.
- **Chain history:** `src/services/chains/history.ts` merges network history (tonapi, eth.blockscout.com, TronGrid, mempool.space) into Recent Activity.
- **Price charts** use real Binance klines (`fetchPriceHistory`); never draw synthetic price history.
- `package.json` overrides `zod` to 4.6.7 to fix GHSA-mrhx-c7xc-m3w5; re-run `RUN_NET_TESTS=1 npx vitest run src/services/chains/stonfi.net.test.ts` after touching TON libraries.
- **Local test chain:** put `VITE_DEV_EVM_RPC=http://127.0.0.1:8545` in `.env.development.local` (git-ignored) and run ganache with chain id 1 and the test mnemonic to send real transactions without real money. Dev server only; the production build ignores it.

## 6. Stage 8 (Dec 2026): Telegram-only product, rewards server
- **Telegram Mini App only** (no standalone website). `VITE_TELEGRAM_ONLY=true` shows "Open in Telegram" outside Telegram; keep it off until the bot is live.
- **Telegram blockchain guidelines:** a multichain TON wallet may send/receive other chains, but never promote or link non-TON apps/dApps, never connect non-TON wallets (TON Connect only), never reward non-TON activity. $CRU is on TON. Earn platforms (`src/config/earnProtocols.ts`) and ecosystem (`src/config/ecosystem.ts`) are TON-only.
- **Rewards server:** `bot/` (Cloudflare Worker + D1). Stores Telegram ID, TON address, points, phone hash; never keys. Client wrapper `src/services/rewardsApi.ts` returns `{available:false}` without `VITE_REWARDS_API`. Deploy guide: `docs/REWARDS_SERVER_RU.md`. Update the privacy policy before it goes live.
- **Quests:** `src/config/quests.ts` + schedule in `src/services/questSchedule.ts` (unlock over time). Promo quests are reviewed manually in the bot.
- **Translations:** new strings use `L('English')`; add translations with `node scripts/merge-phrases.mjs <json>` (format `{ "English": { ru, uk, es, de, fr, th } }`).
- Report: `docs/STAGE8_REPORT_RU.md`.
- **Bot launch:** `bash bot/deploy.sh` (guide `docs/BOT_LAUNCH_RU.md`). `POST /api/backup` relays the encrypted .cruoto to the user's own bot chat (validated, 8 KB, 5/hour, never stored). Production build gets `VITE_REWARDS_API` from the GitHub repo variable; `vite.config.ts` swaps `*.workers.dev` in the CSP for that exact origin.
- Vault creation asks for the password/PIN twice.

## 7. Bot on own VPS (Dec 2026)
- The bot/rewards server runs on the owner's Contabo VPS, not Cloudflare: `bot/node/server.ts` (Node HTTP + node:sqlite D1 adapter) in Docker container `cruoto-bot`, `/opt/cruoto-bot`, behind the existing `supabase-caddy` at `https://cruoto.185-174-254-50.sslip.io`. Deploy: `bash bot/vps/deploy.sh`. Other projects (QREMA, Business OS, Supabase) share that server and Caddy: never restart or reconfigure them.
- Bot UI is a button menu (`bot/src/menu.ts`, 7 languages): wallet, invite, address, rewards, contact manager (relayed to ADMIN_IDS, nothing stored), help. Logo via `setMyProfilePhoto` (`POST /setup?avatar=1`).
- **Crypto checks (TON):** `src/services/chains/tonCheck.ts`. A check is a one-time W5 wallet; its key is derived from the sender's phrase (`cruoto-check:{n}`) and travels only in the link `?startapp=chk_<base64url key>`. Claim/take back sweeps the whole balance (`sweepCheck`). Creating is behind Beta `TON_CHECKS` (off) until a real-funds test; claiming is always on (`src/components/wallet/CheckClaim.tsx`). `rewardsApi` sends nothing in a check session (`src/services/checkParam.ts`) so the key never reaches our server.
- **Aura and "Pay me":** `src/services/aura.ts` + `components/ui/Aura.tsx` draw a picture from the whole (normalised) address; shown on Receive, Send (recipient, contacts, summary) and the pay sheet. `src/services/payLink.ts` builds `?startapp=pay_<base64url {a,m,c}>` (no secrets); `PayRequestSheet` hands it to Send via `services/sendDraft.ts`. A sheet opened with `openModal(x, true)` while locked now opens after unlock/creation.
- **Loading:** only English is bundled; other languages load on demand (`loadLocale`, awaited in `main.tsx` before first paint). Bottom sheets, Settings, Legal and charts are lazy. `LEGAL_VERSION` lives in `src/legal/version.ts` (test keeps it equal to en.json).

## 8. Stage 9 (Dec 2026): speed, screen tests, address book
- **Bundle:** `manualChunks` in `vite.config.ts` is a function (a map missed `react-dom/client`). The W5 contract comes from `src/services/chains/tonWallet.ts` (deep import of `@ton/ton/dist/wallets/v5r1/...`); `TonClient` (with zod and axios, ~600 KB) is loaded only through `loadTonClient()`. Never import `@ton/ton` statically in code that runs at start. Bitcoin signer and STON.fi SDK are dynamic imports in `txEngine.ts`.
- **Placeholders:** `balancesReady` (usePortfolio) shows skeletons instead of `$0.00` until the first balance request for the account finishes; chain history has an in-memory per-account cache in `WalletTab`.
- **Address book:** `src/components/modals/AddressBook.tsx` (modal `contacts`, opened from Tools). `addContact` refuses the same address in another spelling (`normalizeAddress`) and returns false; `updateContact` renames.
- **Unlock input:** `src/services/secretKind.ts` remembers only whether the secret is a PIN or a password, so unlock opens the right input.
- **Telegram Back button:** `bindTelegramBack` (telegramApp.ts) closes the open sheet / legal shield.
- **Screen tests:** `src/screens.test.tsx` (happy-dom + Testing Library) runs the real App offline: legal shield, import of the public `abandon…about` phrase, wrong/right password, tabs, address book. `npm run lint` must stay at 0 problems.
- Real-funds and Telegram checklist for the owner: `docs/REAL_FUNDS_TEST_PLAN_RU.md`.
