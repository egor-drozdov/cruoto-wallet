# Security and Architecture

> Provided for transparency. This is not legal advice; for questions about your own situation ask a qualified professional.

*Version: 2026-12-01*

A plain description of how Cruoto works, what is on your device, and which outside services it contacts. You can verify all of it in the open-source code.

## 1. No Cruoto backend

Cruoto has no servers of its own that hold user data: no database, no accounts, no analytics, no logs. The app is static files served by GitHub Pages. This is what we mean by zero backend.

It does depend on public services (listed below) and on a Telegram bot function that only answers /start and /help with a button. "Zero backend" therefore means no Cruoto-operated user database, not no network access.

## 2. Keys

Your recovery phrase (12 or 24 words, BIP-39) is created in your browser. From it the app derives addresses for TON (W5 wallet), Ethereum, Base, Arbitrum, BNB Chain, Polygon (one EVM address), TRON and Bitcoin (native SegWit).

The phrase is encrypted with AES-256-GCM using a key derived with PBKDF2-SHA256 (600,000 iterations). Older vaults with 120,000 iterations can still be opened. Failed unlock attempts are limited with increasing delays. An optional decoy password opens a separate empty-looking wallet.

A decoy slot and a real slot have the same size and are both processed on every unlock so that storage size or timing does not reveal which one exists.

## 3. What is not protected

If someone copies your encrypted vault from your browser storage, they can try to guess your password offline. A long password is much safer than a short PIN.

Settings, address book, labels and transaction cache are not encrypted. Malicious browser extensions or malware on your device can read what your browser can read.

## 4. Services your device contacts

The browser calls these hosts directly. The list is enforced by the app's Content Security Policy.

- TON: tonapi.io, toncenter.com, mainnet.tonhubapi.com
- EVM: publicnode.com endpoints, mainnet.base.org, arb1.arbitrum.io, bsc-dataseed.bnbchain.org, polygon-rpc.com, 1rpc.io, eth.llamarpc.com
- TRON: api.trongrid.io. Bitcoin: mempool.space, blockstream.info
- Prices: data-api.binance.vision, coins.llama.fi, api.coingecko.com. Fiat rates: open.er-api.com
- Swap quotes: api.ston.fi. Address risk: api.gopluslabs.io. Ethereum history: eth.blockscout.com
- Telegram web-app SDK: telegram.org, loaded only inside Telegram

## 5. Open source and verification

The full source code is public on GitHub. You can read it, build it yourself and compare it with what is deployed. Do not trust, verify.
