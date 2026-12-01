# Privacy Policy

> Provided for transparency. This is not legal advice; for questions about your own situation ask a qualified professional.

*Version: 2026-12-01*

Cruoto is designed to collect as little data as possible. This policy explains what stays on your device and what third parties can see.

## 1. Short version

We run no user accounts, no database, no analytics and no tracking. We do not collect your name, email, phone number, recovery phrase or keys.

The app is a set of static files. Almost all processing happens in your browser or in Telegram on your device.

## 2. Data stored on your device

Recovery phrase: encrypted with AES-256-GCM using a key derived from your password or PIN with PBKDF2-SHA256 (600,000 iterations), stored in your browser's local storage.

Stored without encryption: settings, language, theme, address book, watch-only labels, transaction history cache, quest progress, staking preview entries, guide and intro flags, beta switches and a cache of market prices. Anyone with access to your unlocked device or browser profile can read these.

- Clearing all data in Settings removes everything above from the browser.
- We do not use cookies.

## 3. What third parties can see

To show balances, prices and send transactions, your browser contacts public services directly. These services can see your IP address, your browser type and the public addresses you query. Depending on what you do, this includes:

- Blockchain nodes and APIs: TON (tonapi.io, toncenter.com), Ethereum-compatible networks (publicnode, 1rpc, llamarpc and network endpoints), TRON (trongrid.io), Bitcoin (mempool.space, blockstream.info).
- Price data: the public market-data mirror of Binance, with DefiLlama and CoinGecko as fallbacks. Fiat exchange rates: open.er-api.com.
- Swap quotes: STON.fi. Address risk checks: GoPlus.
- Hosting: the app is served by GitHub Pages, which sees ordinary web-server data such as your IP address.
- Telegram: when you open the app inside Telegram, Telegram provides its own web-app interface and may share limited technical data such as your language.

## 4. Telegram bot

The Cruoto bot only replies to your commands with a message and a button that opens the app. It runs as a stateless function: it stores no messages, no user identifiers and no logs of its own. Telegram itself processes your messages under its own privacy policy.

## 5. Your rights

Because we do not hold your personal data, there is generally nothing for us to export or delete. You control your data directly in your browser. If you believe we hold personal data about you, contact https://github.com/egor-drozdov/cruoto-wallet/issues.

## 6. Children

The Software is not intended for people under 18.

## 7. Changes

We will update this policy if the way the Software handles data changes. The version date is shown at the top.
