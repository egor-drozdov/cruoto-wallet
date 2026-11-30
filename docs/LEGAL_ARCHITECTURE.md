# Cruoto Wallet ($CRU) — Zero-Entity Non-Custodial Legal Architecture

> **Disclaimer:** This technical architecture document summarizes the software-engineering boundaries implemented in Cruoto Wallet to preserve pure non-custodial, open-source software publisher status. It is not formal legal advice.

## Core Architectural Boundaries (10 Mandatory Rules)

1. **Zero Backend Database & Zero Data Controller Liability (GDPR / Kazakhstan Data Law):**
   - No backend database exists. No Telegram IDs, IP addresses, wallet addresses, or transaction histories are logged or transmitted to the software authors.
   - All encrypted vaults (AES-256-GCM), `.cruoto` keyfiles, decoy vaults, contacts, paper-trading sandboxes, and analytics remain 100% locally in the user's browser storage.
2. **Standard Official Account Contracts Only:**
   - Derives exclusively standard **TON `WalletContractV5R1` (`W5`)** and standard **EVM BIP-44 (`secp256k1`)** accounts. Zero custom escrow smart contracts that hold or lock user funds.
3. **No Token Factory & No Paid Third-Party Listings:**
   - The Explore Verified Ecosystem directory links strictly to established canonical protocols (Fragment, Getgems, STON.fi, DeDust, TON DNS, Uniswap, Aave, Lido, Tonstakers).
4. **Non-Security Fair-Launch Utility Design for `$CRU`:**
   - Fixed supply of `100,000,000 CRU`, zero ICO/presale, zero profit promises.
   - `80%` allocated to public STON.fi v2 pool with LP tokens permanently burned (`0:000...000`), `20%` in an autonomous ownerless quest faucet, and mint authority permanently revoked (`contracts/revoke-admin.ts`).
   - Sole utility: Software Interface Fee Discounts (`0.50% -> 0.25% -> 0.00%`) and VIP UI Themes.
5. **On-Chain Software Interface Routing Fee:**
   - Swaps and batch sends route directly from the user's device to external decentralized smart contracts (STON.fi, DeDust, 1inch, 0x, LI.FI). The `0.50%` / `0.30%` interface fee is collected autonomously via the protocol's on-chain `referrer` / `feeRecipient` parameter.
6. **Zero Fiat, Zero Banks, Zero P2P Escrow:**
   - Strictly crypto-to-crypto client-side interaction. Currency display (`$ / € / ₸ / ₺ / £`) is a read-only exchange-rate calculator.
7. **Direct Client-to-Fragment Gateway:**
   - Composes direct on-chain transactions to official Fragment smart contracts; Cruoto never acts as a reseller of Telegram Stars or Premium.
8. **OFAC Sanctions & Restricted Jurisdiction Shield:**
   - Integrates keyless `GoPlus Security API` address risk & sanctions screening plus user self-certification excluding restricted jurisdictions (`KP`, `IR`, `SY`, `CU`).
9. **Mandatory Click-Wrap Legal Shield Before Key Generation:**
   - Users explore live prices, charts, and educational Paper Trading freely, and must explicitly check all 4 non-custodial MIT software acknowledgments before generating or importing private keys.
10. **Transparent Open-Source Audit Hub:**
    - Settings displays live Zero-Data Proof (`0` databases, `0 bytes` collected, `100%` local AES-256-GCM) and the full MIT License.

## Multi-Jurisdictional Alignment

| Jurisdiction | Relevant Framework | Alignment Mechanism |
|---|---|---|
| **European Union** | **MiCA Recital 83 & Art. 4(2)** | Purely decentralized, non-custodial open-source software interfaces that never take custody or control of crypto-assets fall outside CASP licensing. |
| **United States** | **FinCEN FIN-2019-G001 (§4.2.1)** | Unhosted wallet software providers that do not exercise total independent control over value are software providers, not Money Transmitters. |
| **Kazakhstan** | **Law on Digital Assets (2023)** | Operates zero fiat rails, zero centralized exchange matching, and zero custody; purely client-side open-source software. |
| **Turkey** | **SPK Crypto Asset Law (2024)** | No Turkish Lira rails, no custody, no P2P escrow, and no localized financial solicitation; pure self-hosted Web3 software. |
