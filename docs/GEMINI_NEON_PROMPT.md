# MASTER PROMPT FOR GEMINI 4 NEON: CRUOTO WALLET ($CRU)
# 100% Self-Custodial, Zero-Backend, Lawyer-Hardened Web3 Super-Wallet (Telegram Mini App & PWA)

You are a Principal Web3 Architect, Senior Full-Stack TypeScript Engineer, and International FinTech Legal-Compliance Specialist.
Your task is to build **Cruoto Wallet** — a production-ready, **100% self-custodial (non-custodial), zero-backend, zero-user-data** multi-chain cryptocurrency software interface built as a **Telegram Mini App (WebApp) & standalone Offline-Capable PWA**.

The highest priority of this project is **ABSOLUTE LEGAL & REGULATORY IMMUNITY FOR AN INDEPENDENT SOLO DEVELOPER OPERATING WITH ZERO REGISTERED LEGAL ENTITY (NO LLC/COMPANY, NO VASP LICENSE) ACROSS KAZAKHSTAN, CIS, EU (MiCA), TURKEY, NORTHERN CYPRUS, AND GLOBALLY**.

Build the complete, working implementation inside `/Users/Yegor/Documents/cruoto` without placeholders or fake demo balances.

> **100% OUT-OF-THE-BOX LOCAL EXECUTION (ZERO EXTERNAL ACCOUNTS OR KEYS REQUIRED NOW):**
> - The user wants to build and test the entire application **locally on their computer first** without registering or connecting any external accounts (no Telegram Bot token, no GitHub setup, no Cloudflare setup, and no Paid API keys required right now).
> - Use **keyless public RPC endpoints and keyless public market APIs** by default, and pre-fill `src/config/brand.ts` with safe valid default TON/EVM addresses so the app launches and works **100% out-of-the-box on `localhost`** (`npm run dev`) immediately after you build it!
> - External connections (GitHub Pages, `@BotFather`, and Mainnet `$CRU` deployment) will be done by the user later using `LAUNCH_GUIDE_RU.md`.

> **IMPORTANT COMMUNICATION & CLARIFICATION RULE FOR GEMINI 4 NEON:**
> - Whenever anything is ambiguous, requires a design/product choice, or could be implemented in multiple ways, **DO NOT guess silently — ASK THE USER questions first!**
> - Always communicate with the user and ask your clarifying questions in **simple, clear, everyday Russian (простыми словами, без сложного технического жаргона)** using the interactive `ask_question` tool (or plain text), while keeping the actual wallet UI in English.
> - Ask as many questions as needed before or during implementation to make sure the user understands and approves every detail.

*(Note: Do NOT include an AI chatbot assistant, DAO governance voting tab, automated recurring DCA scheduler, shake-to-hide accelerometer listener, custom price alert bells, hidden codeword sub-accounts, panic-wipe 3rd PIN, 1-click user token creator, paid third-party ad slots, custom escrow inheritance/multisig contracts, or profile achievement badges).*

---

## 1. LAWYER-VETTED "ZERO-ENTITY" COMPLIANCE ARCHITECTURE (10 MANDATORY RULES)

To ensure the software developer cannot be classified as an unlicensed VASP, token issuer of unregistered securities, escrow custodian, or data controller in any jurisdiction (including under Kazakhstan's Law on Digital Assets, EU MiCA Art. 4(2) & Recital 83, US FinCEN FIN-2019-G001, and Turkish SPK rules), you MUST strictly enforce these 10 boundaries:

1. **Zero Backend Database & Zero User Tracking (No Data Controller Liability):**
   - Do **NOT** create any server database that logs or links Telegram User IDs, IP addresses, or wallet addresses.
   - All wallet state, encrypted keys, `.cruoto` keyfiles, decoy vaults, paper-trading positions, address book contacts, custom tokens, watch-only addresses, savings goals, settings, and analytics run **100% locally on the user's device**, communicating directly from the user's browser to public blockchain RPC nodes and public read-only APIs.
2. **Standard Official Account Contracts Only (Zero Custom Escrow Liability):**
   - Use **ONLY** official, battle-tested standard wallet derivations: standard **TON `WalletContractV5R1` (`W5`)** and standard **EVM EOA (`secp256k1` BIP-44)** accounts.
   - Do **NOT** deploy custom self-written escrow contracts that lock user funds.
3. **Zero Third-Party Token Factory & Zero Paid Third-Party Ad Listings (Anti-Fraud Liability Shield):**
   - Do **NOT** include a user token creator factory or paid third-party ad slots.
   - The **Explore Verified Ecosystem** directory must only link to established, canonical decentralized protocols (*Fragment*, *Getgems*, *STON.fi*, *DeDust*, *Uniswap*, *Aave*, *Lido*, *Tonstakers*).
4. **Strict Non-Security / Fair-Launch Utility Architecture for `$CRU` (EU MiCA Art. 4(2) & Howey Test Exemption):**
   - `$CRU` (`100,000,000 CRU` fixed supply) is structured as an **Ownerless, Fair-Launch Interface Loyalty & Fee-Discount Utility Token** (`80%` allocated to the burned-LP public STON.fi liquidity pool / fair launch, `20%` locked in the autonomous ownerless quest faucet contract).
   - Do **NOT** include any presale/ICO modules or investment return promises on `$CRU`. `$CRU` has zero investment solicitation and serves strictly to unlock **Software Interface Fee Discounts (`0.50%` -> `0.25%` -> `0.00%`)** and **VIP UI Themes**.
5. **Pure Software Interface Routing Fee Framing (Main Revenue Stream Paid Directly to Founder's Cruoto Wallet Account):**
   - Every instant swap, cross-chain swap, and conditional limit/TP/SL order is routed directly from the user's device to external decentralized smart contracts (**STON.fi**, **DeDust**, **1inch Limit Order Protocol**, **0x / LI.FI**, **Symbiosis**).
   - Frame the `0.50%` swap fee (and `0.30%` Multi-Sender batch tool fee) strictly as an on-chain **"Software Interface Routing Fee"** collected autonomously by the external DEX smart contract's `referrer` / `feeRecipient` parameter and sent directly to the founder's own main wallet address (`FEE_RECIPIENT_TON` and `FEE_RECIPIENT_EVM`).
6. **Zero Fiat, Zero Banks, Zero P2P Escrow:**
   - Strictly crypto-to-crypto client-side interaction. No bank card widgets, no fiat deposits/withdrawals, and no P2P escrow order books.
   - The Display Reference Currency switcher (`$ USD / € EUR / ₸ KZT / ₺ TRY / £ GBP`) is strictly a read-only client-side exchange-rate calculator.
7. **Direct Client-to-Fragment Gateway (Not a Reseller of Telegram Stars/Premium/@Usernames):**
   - When a user buys Telegram Stars, Telegram Premium, `@usernames`, or `+888` numbers, Cruoto acts solely as a **client-side transaction composer to official Fragment smart contracts**. If the user pays from `USDT`, the client first executes a decentralized DEX swap (`USDT -> TON` via STON.fi, collecting the `0.50%` software routing fee) and then signs the direct on-chain transaction to Fragment.
8. **Automated Restricted-Jurisdiction & OFAC Sanctions Shield:**
   - Include a client-side jurisdiction & sanctions compliance gate blocking OFAC-sanctioned addresses (via `GoPlus Malicious/Sanctioned Address API`) and requiring user self-certification that they are not accessing the software from restricted/sanctioned jurisdictions (e.g., US SEC/OFAC restricted list, KP, IR, SY, CU) or in violation of local domestic laws.
9. **Frictionless "Explore-First" Onboarding + Mandatory Click-Wrap Legal Shield Gate:**
   - **Explore-First UX (3x Higher Conversion):** When a brand-new user opens Cruoto Wallet for the first time, allow them to immediately see and explore the live interface (real-time token prices, candlestick charts, Paper Trading sandbox, 11 DeFi Earn pools & yield calculators, and Bonuses quests) with a prominent glowing top banner: **`🔐 Create or Import Your Self-Custodial Wallet in 10s (+50 $CRU Welcome Bonus)`**.
   - **Mandatory Legal Gate Before Key Generation:** As soon as the user taps **"Create Wallet"**, **"Import Wallet"**, **"Receive"**, **"Send"**, **"Swap"**, or **"Claim Bonus"**, open the mandatory **Legal Disclaimer & Non-Custodial Software License** Bottom Sheet requiring explicit checkmarks on 4 statements before generating or importing their 12/24-word phrase:
     1. **Pure Open-Source Software Interface (MIT License, "AS IS"):** *"I understand that Cruoto is pure open-source client-side interface software provided 'AS IS' without warranties. The independent software authors do not operate a financial institution, VASP, crypto exchange, custodian, or brokerage."*
     2. **Exclusive User Responsibility for Keys:** *"I understand that my secret recovery phrase (12/24 words) is stored solely on my device. If I lose my phrase and my encrypted `.cruoto` backup file, no one can recover my funds."*
     3. **Direct Third-Party DeFi Protocols:** *"I understand that Swap, Limit Order, Cross-Chain, and Earn features connect my wallet directly to independent third-party smart contracts. Displayed APY rates are historical on-chain metrics reported by those protocols, not promises or guarantees by the interface."*
     4. **Jurisdiction & Sanctions Compliance:** *"I confirm that I am not a sanctioned individual and that my use of self-hosted blockchain software complies with the laws of my country of residence."*
10. **Dedicated "Privacy, Zero-Data & Open-Source Audit" Hub in Settings:**
    - Include a live **"Zero-Data Proof"** panel in Settings showing:
      - `Server Databases Connected: 0`
      - `Personal Data / IP Logs Collected: 0 bytes`
      - `Private Keys Stored: 100% Local AES-256-GCM Vault`
      - Full embedded text of the **MIT Open-Source Software License** and a **"Verify Client Build & Open-Source Code"** inspector modal.

---

## 2. CENTRALIZED BRAND & FOUNDER FEE-RECIPIENT CONFIG (`src/config/brand.ts`)

Create a single configuration file `src/config/brand.ts` containing:
- `APP_NAME`: `"Cruoto Wallet"`
- `TOKEN_SYMBOL`: `"CRU"`
- `TOKEN_NAME`: `"Cruoto Loyalty Utility Token"`
- `TOKEN_TOTAL_SUPPLY`: `100_000_000` (`100,000,000 CRU` — 80% Fair-Launch Pool / 20% Autonomous Quest Vault)
- `FEE_RECIPIENT_TON`: The founder's personal TON wallet address created inside Cruoto Wallet (where all TON DEX swaps & Multi-Sender automatically send the `0.50%` / `0.30%` software interface routing fee).
- `FEE_RECIPIENT_EVM`: The founder's personal EVM wallet address (`0x...`) created inside Cruoto Wallet (where all Base, Arbitrum, Ethereum, and Cross-Chain swaps automatically send the `0.50%` / `0.30%` software interface routing fee).
- **Founder 1-Click Config Helper in Settings:** In the Settings -> Developer/Audit section, include a **"Copy My Wallet Addresses as `brand.ts` Fee Config"** button so the founder can create their own main wallet inside Cruoto Wallet, tap one button to copy their ready-made `FEE_RECIPIENT_TON` and `FEE_RECIPIENT_EVM` snippet, paste it into `src/config/brand.ts`, and receive 100% of all users' interface fees directly into their own main account inside Cruoto Wallet!
- `FEE_TIERS` (configurable in `brand.ts` with optional USD-equivalent threshold fallback so tiers remain balanced regardless of token price):
  - **Starter (`< 500 CRU`):** `0.50%` swap interface fee (`50 bps`) + `0.30%` Multi-Sender tool fee.
  - **Silver (`500 – 1,999 CRU`):** `0.25%` swap interface fee (`25 bps` — *50% Software Fee Discount*) + `0.15%` Multi-Sender tool fee.
  - **VIP Gold (`>= 2,000 CRU`):** `0.00%` swap interface fee (`0 bps` — *100% Software Fee Waiver + Free Multi-Sender + VIP Gold Royal & Cyber Neon Themes + Coin Sound Effects + Animated Golden Account Border*).

---

## 3. VISUAL DESIGN, VIP `$CRU` THEMES, REFERENCE CURRENCY CALCULATOR, AUTO-FAILOVER RPC & OFFLINE PWA

1. **Language:** **100% English** across all screens, modals, legal disclaimers, and documentation (plus a dedicated Russian founder guide `LAUNCH_GUIDE_RU.md` in the root folder).
2. **Telegram Native Styling + 5-Mode Theme Switcher:**
   - Standard Themes: **Dark Mode** (`#0f172a` / `#17212b`), **Light Mode** (`#ffffff` / `#f1f5f9`), **Auto (Telegram Sync)**.
   - **VIP Exclusive Themes (Unlocked automatically for holders of `>= 2,000 $CRU`):** **VIP Royal Gold Theme** (24k gold gradients, holographic golden card borders, Web Audio coin-clink sound effects) and **VIP Cyber Neon Theme**.
3. **Display Reference Currency Switcher (`$ USD` | `€ EUR` | `₸ KZT` | `₺ TRY` | `£ GBP`):**
   - Pure read-only exchange rate reference calculator in the header/settings.
4. **0.2-Second Local-Cache Instant Boot, Home Screen Shortcut (`+50 $CRU`) & Offline QR Cashier Mode:**
   - Cache portfolio snapshot, public addresses, QR codes, and Address Book in local storage + PWA Service Worker so the app boots in `< 0.2s` and allows generating **Receive QRs**, **Cruoto Pay Merchant QRs**, and viewing saved contacts even offline.
   - Integrate Telegram WebApp `addToHomeScreen()` / PWA install prompt via **"📲 Add Cruoto to Phone Home Screen (+50 $CRU Bonus)"**.
5. **Multi-Node Auto-Failover RPC Engine (<10ms Failover):**
   - Pool of 4 redundant public RPC endpoints per chain (TON & EVM) with automatic `< 10ms` failover and live **`🟢 RPC Health: 22ms (Auto-Failover Active)`** badge in Settings.
6. **1-Tap `Token ↔ Fiat Valuation` Input Toggle, Live Gas Traffic Light (`🟢 Low Gas: $0.003` / `🟡 Normal` / `🔴 Congested`), Privacy Eye (`***`), & High-Contrast Address Prefix/Suffix Highlighting (`UQAbc1...9xYz88`).**

---

## 4. ADVANCED CHARTS, `$CRU` ON-CHAIN TRUST PROOF, PAPER TRADING SIMULATOR, IN-APP MINI EXPLORER & PNL SHARE CARDS

1. **Full Portfolio Analytics Drawer (Top-Right Pie Chart Button):**
   - Asset & chain allocation donut/pie chart (`%` and valuation share).
   - Full-portfolio performance & PnL across **6 selectable timeframes**: `24H`, `1W`, `1M`, `3M`, `6M`, `1Y`.
   - **"$CRU Fee Savings Tracker" Banner** (*"💎 You have saved $48.50 in interface fees with $CRU!"*).
   - **1-Click PDF & CSV Portfolio / Transaction Statement Export** generated 100% locally in the browser.
2. **Built-In Mini Blockchain Transaction Explorer Sheet (With TON Excess Gas Refund Net Calculator & EVM Speed-Up/Cancel):**
   - Clicking any transaction opens an **In-App Blockchain Explorer Modal** showing Block Status, Timestamp, Tx Hash, DEX Routing Path, and 1-tap external links (*Tonviewer*, *Basescan*, *Arbiscan*, *Etherscan*).
   - **Smart TON Excess Gas Refund Calculation:** Automatically nets out incoming `Excesses (0xd53276db)` gas refund messages on TON transactions — displaying clearly: **`⛽ Net Network Fee: 0.018 TON ($0.03) — Excess Gas Automatically Refunded ✅`**.
   - **Pending EVM Transaction Controls:** 1-tap **`🚀 Speed Up (Bump Gas)`** and **`✕ Cancel Transaction (Nonce Replacement)`** buttons.
3. **Per-Token Analytics, Multi-Mode Charts (`Line` | `Candlesticks` | `OHLC Bars` across `24H, 1W, 1M, 3M, 6M, 1Y`), "What-If Time Machine" Calculator & Paper Trading Simulator:**
   - **Built-In Paper Trading Simulator (Educational Sandbox):** Clearly labeled *"🎓 Local Practice Sandbox — Virtual Play Credits Only (No Monetary Value)"* so beginners can practice virtual Long / Limit / Take-Profit / Stop-Loss orders on live charts with zero regulatory or financial risk.
   - **Dedicated `"🛡️ $CRU On-Chain Security & Fair-Launch Proof"` Card on the `$CRU` Token Screen:**
     Displays live verifiable on-chain badges that build maximum confidence for DEX traders:
     - `✅ Mint Authority: Permanently Revoked (0:000...000)`
     - `✅ Liquidity Pool (STON.fi): LP Tokens Permanently Burned (100% Rug-Proof)`
     - `✅ Owner / Admin Freeze Backdoors: None (100% Immutable TEP-74)`
     - `📊 1-Tap Verify on DexScreener / GeckoTerminal / Tonviewer`
4. **Viral Shareable PnL & Receipt Image Generator (with Referral QR Code) + Whale Watcher (Watch-Only Portfolios).**

---

## 5. REAL BLOCKCHAIN CORE, W5 GASLESS USDT, ANTI-PHISHING FIREWALL, CEX MEMO GUARD, COPYCAT SIREN & DECOY WALLET

1. **12-Word or 24-Word Mnemonic Generation & Import (`@scure/bip39`) + 3-Random-Word Verification + Encrypted `.cruoto` Cold-Backup Keyfile.**
2. **HD Multi-Account Support + 1-Tap `"🔄 Transfer Between My Accounts"`:**
   - Create and switch between personal sub-accounts (*"Main Account"*, *"Savings Vault"*, *"Trading Account"*) derived from the single seed phrase, and transfer between them in 1 tap.
3. **Secret "Decoy PIN / Duress Wallet" ("Двойное дно"):**
   - Entering the **Primary PIN** unlocks the real multi-account vault; entering the **Decoy PIN** silently unlocks an isolated secondary derived account holding minimal dust ($5).
4. **TON Wallet V5 (`W5`) Gasless USDT Transfers:**
   - Use standard **TON `WalletContractV5R1` (`W5`)** so network fees for sending `USDT (TON)` can be deducted directly in cents of `USDT` via decentralized W5 gasless relay when the user has `0 TON`.
5. **Smart CEX Deposit Memo / Comment Guard (Binance, Bybit, OKX, KuCoin, MEXC, Gate, HTX Detector):**
   - Prevents users from accidentally sending `TON` or `USDT-TON` to a centralized exchange deposit address without a mandatory `Memo / Comment Tag`.
6. **Verified Blue Badge (`✓`) & Fake Copycat Token Siren (`⚠️ FAKE COPYCAT TOKEN CONTRACT`).**
7. **Built-In dApp Connectivity (`TON Connect 2.0` & `WalletConnect v2`), Anti-Phishing Domain Firewall & 1-Click Approval Revoker:**
   - Inspects external dApp domains against lookalike/phishing databases (`🛑 STOP: PHISHING DOMAIN DETECTED`) and allows 1-click revocation of active token allowances.
8. **Recipient Address Risk & Sanctions Shield (`GoPlus Security API`), Clipboard Hijack Guard, Cross-Chain Mismatch Blocker, Human-Readable Transaction X-Ray Simulator, `.ton`/`.eth` DNS, Local Address Book, and Local TOTP 2FA + Biometrics.**

---

## 6. THE CORE TABS & SUPER-APP MODULES

### Module A: Wallet Home, "⭐ Fragment Hub (Stars, Premium, @Usernames & +888 Numbers)", "Convert Dust to $CRU", Cruoto Pay QR, Anti-Scam Gift Envelopes, Split Bill & Multi-Sender
- **Top Bar:** Account / Watch-Only Switcher, Gas Traffic Light pill (`🟢 $0.003`), `$CRU Tier` badge, Display Currency toggle (`$ / € / ₸ / ₺`), Privacy Eye (`***`), dApp Scanner, Theme Switcher, and Portfolio Analytics Pie Chart button.
- **1-Click "Sweep Dust to `$CRU`" Banner (Strictly into `$CRU`):**
  - Converts small leftover token balances (`< $5`) strictly into **`$CRU`** via decentralized DEX routing to help the user unlock higher fee-discount tiers and drive organic buy volume into the STON.fi `$CRU` pool.
- **Asset View Switcher (`Tokens` | `NFTs & Telegram Gifts` | `Watch-Only Whales`).**
- **7 Quick Actions on Home Screen:**
  1. **Send** (with `🔄 Between My Accounts`, CEX Memo Guard, `Token ↔ Fiat` toggle, Recipient Risk Shield, Clipboard Guard, `.ton`/`.eth` DNS, Address Book, Transaction X-Ray, and W5 Gasless `USDT`).
  2. **Receive & "Cruoto Pay QR"** (Works offline! Standard Address QR + **Kaspi QR-style instant merchant invoice terminal**).
  3. **⭐ Telegram Stars, Premium, `@Usernames` & `+888` Numbers (Direct Fragment Smart-Contract Gateway):**
     - Composes direct on-chain transactions to official Fragment contracts (if paying from `USDT`, routes a DEX swap `USDT -> TON` first, collecting the `0.50%` Software Interface Routing Fee into the founder's Cruoto wallet address).
  4. **Gift Check (100% Non-Custodial URL `#hash` Telegram Crypto Gift Envelopes with 72-Hour Anti-Scam Timelock & Anti-P2P Fraud Warning).**
  5. **Split Bill** (Group Payment Request card for Telegram chats where friends tap *"Pay My Share"* directly on-chain).
  6. **Multi-Sender** (Batch send up to 100 addresses — `0%` fee for VIP Gold `$CRU` holders, `0.30%` Software Interface Routing Fee for others).
  7. **Swap** (Opens Swap & Spot Orders Tab).

### Module B: Swap, Multi-DEX Rate Comparison, 24h Movers & Limit / TP / SL Orders
- **"🔥 24h Market Movers & Trending Tokens" Carousel (Top of Swap Screen)** with 1-tap **"Quick Swap"**.
- **Visual Multi-DEX Price Comparison Card** (*"Checked 4 Liquidity Pools: STON.fi ($100.40 — Best Rate ✅) vs DeDust ($99.20) • You Save +$1.20"*).
- **4 Sub-Modes (`Instant Swap` | `Cross-Chain Bridge` | `Limit / TP / SL Orders` | `Dust -> $CRU`).**
- **Built-In `🛡️ MEV & Slippage Protection Shield` Toggle + Copycat Siren + Anti-Scam Detector + Transaction X-Ray Simulator + `$CRU` Tiered Fee Discount Engine (`0.50%` -> `0.25%` -> `0.00%`).**

### Module C: Multi-Protocol DeFi Earn (11 Battle-Tested External Protocols), Side-by-Side Comparison Matrix & Visual "Smart Savings Goals" (Копилки)
- **Expanded Multi-Protocol DeFi Yield Selector (11 External Decentralized Protocols — 100% Direct Peer-to-Contract):**
  - **TON Ecosystem:**
    1. **Tonstakers (`tsTON`)** — Liquid Staking (~4.2% historical APY)
    2. **Bemo (`stTON`)** — Liquid Staking (~4.4% historical APY)
    3. **Hipo Finance (`hTON`)** — Decentralized TON Staking (~4.5% historical APY)
    4. **STON.fi & DeDust Liquidity Vaults** — `TON/USDT` LP Yield (~12.5%–18.4% historical APY)
  - **Stablecoin & EVM Yield Ecosystem (Base / Arbitrum / Ethereum):**
    5. **Ethena (`sUSDe`)** — Staked Delta-Neutral Synthetic Dollar (~11.8% historical APY)
    6. **Sky / MakerDAO (`sUSDS` Savings Rate)** — Decentralized Stablecoin Savings (~6.5% historical APY)
    7. **Morpho Blue Curated Vaults (`USDC`/`USDT`)** — Institutional DeFi Lending (~7.4% historical APY)
    8. **Aave v3 (`aUSDT`/`aUSDC`)** — Blue-Chip Liquidity Pool (~5.8% historical APY)
    9. **Compound v3 (`cUSDCv3`)** — Algorithmic Money Market (~5.4% historical APY)
    10. **Pendle Finance Fixed-Yield PT Vaults** — Fixed-Rate Decentralized Yield (~9.2% historical APY)
    11. **Lido (`wstETH`) & Rocket Pool (`rETH`)** — ETH Liquid Staking (~3.1%–3.4% historical APY)
- **Interactive "Compare All 11 Protocols Side-by-Side" Matrix Modal** (sort by Historical APY, Chain, Withdrawal Speed, Protocol TVL).
- **Visual "Smart Savings Goals" (Умные копилки с полоской прогресса 0% -> 100%)** powered directly by any of the 11 external protocols above.

### Module D: Bonuses (`$CRU` Free Loyalty & Fee-Discount Ecosystem), Smart Unlock Vesting, Fee Savings Calculator & Canonical Web3 Directory
- **`$CRU` Loyalty Tier Card, Smart Unlock Progress, Fee Savings Counter & Live Burn Counter (`🔥 Total $CRU Burned`):**
  - Free quest-earned `$CRU` immediately activates **Silver (`50% OFF`)** and **VIP Gold (`100% OFF` + Royal Gold Theme)** inside the wallet from second one, while external transferability unlocks proportionally to the user's on-chain swap volume (protecting the STON.fi liquidity pool from airdrop dumpers!).
- **Interactive "Fee Discount Calculator" Slider:** Shows how much a user saves in Software Interface Routing Fees at their monthly swap volume by holding `500 $CRU` (Silver 50% off) or `2,000 $CRU` (VIP Gold 100% fee waiver).
- **Anonymous On-Chain "🏆 Top-20 `$CRU` Loyalty Leaderboard"** (truncated public addresses `UQAbc1...9xYz` only).
- **On-Chain Referral Link (`?ref=UQ...`) & 6 Free Loyalty Quests:**
  1. **Invite Friend:** `+100 CRU` to inviter, `+50 CRU` welcome bonus to friend.
  2. **Add Cruoto Icon to Phone Home Screen:** `+50 CRU`.
  3. **Daily Check-In Streak:** `+10 CRU` every 24h.
  4. **First Swap / Limit Order:** `+150 CRU`.
  5. **First Earn / Savings Goal Deposit:** `+200 CRU`.
  6. **Send Gift Check / Split Bill:** `+50 CRU`.
- **Curated Canonical Web3 Directory ("Explore Verified Ecosystem"):** Links strictly to verified blue-chip ecosystem dApps (*Fragment*, *Getgems*, *STON.fi*, *DeDust*, *TON DNS*, *Uniswap*, *Aave*, *Lido*).

---

## 7. AUTONOMOUS OWNERLESS `$CRU` CONTRACTS, LP BURN SCRIPT, GITHUB PAGES AUTO-DEPLOY & STATELESS BOT

1. **`/contracts` — Autonomous Ownerless `$CRU` Jetton (`100,000,000 CRU`), STON.fi Pool + LP Burn Script & Quest Claim Contract:**
   - `deploy-cru.ts`: Deploys the standard **TON Jetton (`TEP-74`)** contract (`100,000,000 CRU` fixed supply).
   - `setup-stonfi-pool-and-burn-lp.ts`: Automated helper script & instructions to deposit 80% of `$CRU` + initial `TON` into a **STON.fi v2 Liquidity Pool** and permanently burn the LP tokens to `0:000...000` (unlocking the green `LP Burned ✅` badge on DexScreener and GeckoTerminal).
   - `revoke-admin.ts`: Permanently burns the Jetton admin/mint authority to `0:000...000` so no new tokens can ever be minted (`Mint Revoked ✅`).
   - Autonomous **Referral & Quest Claim Smart Contract** holding the 20% community loyalty reserve.
2. **`.github/workflows/deploy.yml` — 1-Click Free GitHub Pages Auto-Deploy:**
   - Include a pre-configured GitHub Actions workflow file `.github/workflows/deploy.yml` that automatically builds the Vite app and deploys it to **GitHub Pages (`https://<username>.github.io/<repo>/`)** for `$0/month` every time code is pushed to `main` (so the founder doesn't even need to configure Cloudflare manually if they prefer GitHub Pages!).
3. **`/bot` — Stateless Telegram Bot Launcher:**
   - 100% stateless Cloudflare Worker (`worker.ts`) with **ZERO user database** responding to `/start` with the welcome card, non-custodial MIT software disclaimer, and blue **"Open Cruoto Wallet"** WebApp button.

---

## 8. DELIVERABLES & VERIFICATION

1. Build the complete application in `/Users/Yegor/Documents/cruoto` using **React 19 + TypeScript + Vite + Tailwind CSS + Lucide Icons + `@ton/ton` + `@ton/crypto` + `viem` + `@scure/bip39`**.
2. Include:
   - `LICENSE` (**MIT License**),
   - `LEGAL_ARCHITECTURE.md` (documenting compliance under Kazakhstan Law on Digital Assets, EU MiCA Recital 83 & Art. 4(2), US FinCEN FIN-2019-G001, and Turkish SPK non-custodial exemptions),
   - `LAUNCH_GUIDE_RU.md` (a crystal-clear, beginner-friendly step-by-step guide in Russian explaining how to push to GitHub, activate free GitHub Pages, connect `@BotFather`, insert the founder's Cruoto wallet addresses into `src/config/brand.ts`, and deploy `$CRU` + the STON.fi pool).
3. Run `npm install` and `npm run build` and verify that the entire project compiles cleanly with **zero errors**.
4. **Clarification Mandate:** Before starting or after each major milestone, if you have ANY questions, suggestions, or edge cases to clarify with the founder, **ask them directly in simple Russian (`ask_question`)** instead of making assumptions on your own.

---

## 9. STRICT QUOTA & TOKEN-SAVING EXECUTION PROTOCOL (CRITICAL)

The user has a strict remaining quota budget (**38% weekly / 50% 5-hour limit**). You MUST execute this build with **maximum token efficiency**:
1. **Batch Parallel File Creation:** Use multiple parallel `write_file` calls in each turn (creating 4–8 complete files per turn) instead of creating files one by one across dozens of turns.Every extra turn re-sends the whole context and wastes quota!
2. **Zero Chatty Narration Between Tool Calls:** Do NOT output long intermediate commentary between tool steps. Write clean, compact, modular TypeScript files directly to disk.
3. **Checkpoint-Driven 3-Phase Build Order (Save to Disk Immediately):**
   - **Batch 1 (Foundation & Core):** `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/config/brand.ts`, `src/types/wallet.ts`, `src/services/cryptoCore.ts` (BIP-39 12/24 words, AES-256-GCM, `.cruoto` keyfile, Decoy PIN, TOTP 2FA, TON W5 + EVM derivation), and `src/services/blockchainRpc.ts` (Auto-failover RPC, market data, STON.fi/0x swap routing, GoPlus security scanner).
   - **Batch 2 (UI Tabs & Modals):** `src/context/WalletContext.tsx`, `src/components/Header.tsx`, `src/components/LegalShieldModal.tsx`, `src/components/ChartsAndPaperTrading.tsx`, `src/components/Modals.tsx` (Send, Receive/Cruoto Pay QR, Gift Envelope, Split Bill, Multi-Sender, Fragment Stars/Premium, Portfolio Analytics, In-App Mini Explorer), and the 4 main tabs (`WalletTab.tsx`, `SwapTab.tsx`, `EarnTab.tsx`, `BonusesTab.tsx`) + `src/App.tsx`.
   - **Batch 3 (Contracts, Bot, Auto-Deploy & Verification):** `/contracts/*` (`$CRU` Jetton, `deploy-cru.ts`, `setup-stonfi-pool-and-burn-lp.ts`, `revoke-admin.ts`), `/bot/worker.ts`, `.github/workflows/deploy.yml`, `LICENSE`, `LEGAL_ARCHITECTURE.md`, `LAUNCH_GUIDE_RU.md`, followed by a single `npm install && npm run build` verification.
