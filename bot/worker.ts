/**
 * CRUOTO WALLET — 100% STATELESS TELEGRAM BOT LAUNCHER (CLOUDFLARE WORKER)
 *
 * Compliance Rule #1: ZERO DATABASE, ZERO USER LOGGING, ZERO IP TRACKING.
 * Only responds to /start with the non-custodial MIT software disclaimer and
 * the blue "Open Cruoto Wallet" Telegram Mini App (WebApp) launch button.
 */

export interface Env {
  BOT_TOKEN: string;
  MINI_APP_URL: string; // e.g. https://<username>.github.io/cruoto-wallet/
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Cruoto Stateless Launcher OK (Zero-DB)', { status: 200 });
    }

    const update = (await request.json().catch(() => null)) as {
      message?: { chat?: { id: number }; text?: string };
    } | null;

    const chatId = update?.message?.chat?.id;
    const text = update?.message?.text ?? '';

    if (chatId && text.startsWith('/start')) {
      const appUrl = env.MINI_APP_URL || 'https://cruoto-wallet.github.io/cruoto/';
      await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          parse_mode: 'HTML',
          text:
            '<b>🔐 Welcome to Cruoto Wallet ($CRU)</b>\n\n' +
            '100% Self-Custodial, Zero-Backend Multi-Chain Web3 Super-Wallet (TON W5 Gasless + EVM).\n\n' +
            '<i>Open-Source MIT Software Interface ("AS IS"). Your keys never leave your device. Zero server databases or user logs.</i>',
          reply_markup: {
            inline_keyboard: [
              [{ text: '🚀 Open Cruoto Wallet', web_app: { url: appUrl } }],
            ],
          },
        }),
      });
    }

    return new Response('OK', { status: 200 });
  },
};
