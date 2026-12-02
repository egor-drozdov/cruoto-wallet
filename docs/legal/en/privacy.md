# Privacy Policy

> Provided for transparency. This is not legal advice; for questions about your own situation ask a qualified professional.

*Version: 2026-12-03*

Cruoto is designed to collect as little data as possible. This policy explains what stays on your device and what third parties can see.

## 1. Short version

The wallet runs no user accounts, no analytics and no tracking. Your recovery phrase, password, PIN and private keys never leave your device, and we never receive them.

The app is a set of static files. Almost all processing happens in your browser or in Telegram on your device. The only server we operate is the Telegram bot and the optional rewards program described in section 4.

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
- Cruoto rewards server: used for the bot, the rewards program and backups to your bot chat (see section 4).

## 4. Telegram bot and rewards server

The Cruoto bot runs on a server operated by us. When you use the bot or the rewards program, the server stores: your Telegram user ID, your referral code and who invited you, your public TON address if the app sends it, your points and completed quests, and, if you confirm your phone, a keyed hash (HMAC-SHA256) of the number. The phone number itself is not stored.

Encrypted backups: if you send a .cruoto backup to your chat with the bot, the encrypted file passes through the server to Telegram and is not stored. Nobody can open it without your backup password.

Contact manager: a question you send with this button is forwarded, with your Telegram name and ID, to the Cruoto managers in Telegram. The server does not store it; the messages stay in the Telegram chats.

The server keeps no message logs and never receives your recovery phrase, password or keys. Telegram processes your messages under its own privacy policy.

## 5. Your rights

Wallet data stays in your browser and you control it directly. For the rewards record described in section 4 you can ask for a copy or for deletion at https://github.com/egor-drozdov/cruoto-wallet/issues.

## 6. Children

The Software is not intended for people under 18.

## 7. Changes

We will update this policy if the way the Software handles data changes. The version date is shown at the top.
