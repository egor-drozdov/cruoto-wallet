/**
 * Small, safe wrapper around Telegram.WebApp. Every call is guarded by the client's
 * Bot API version, so older Telegram apps simply skip features they do not have.
 */

interface TgWebApp {
  version?: string;
  colorScheme?: 'light' | 'dark';
  isVersionAtLeast?: (v: string) => boolean;
  setHeaderColor?: (c: string) => void;
  setBackgroundColor?: (c: string) => void;
  setBottomBarColor?: (c: string) => void;
  disableVerticalSwipes?: () => void;
  onEvent?: (e: string, cb: () => void) => void;
  BackButton?: { show: () => void; hide: () => void; onClick: (cb: () => void) => void; offClick: (cb: () => void) => void };
}

export function tgWebApp(): TgWebApp | null {
  try {
    const w = window as unknown as { Telegram?: { WebApp?: TgWebApp & { initData?: string } } };
    const app = w.Telegram?.WebApp;
    // The SDK script defines WebApp even in a normal browser; only a real launch has initData.
    return app && app.initData ? app : null;
  } catch {
    return null;
  }
}

const atLeast = (app: TgWebApp, v: string) => {
  try {
    return Boolean(app.isVersionAtLeast?.(v));
  } catch {
    return false;
  }
};

/** Paints Telegram's own top bar, background and bottom bar in the wallet's theme colours. */
export function paintTelegramChrome(bg: string, bottom: string): void {
  const app = tgWebApp();
  if (!app) return;
  try {
    if (atLeast(app, '6.1')) {
      app.setHeaderColor?.(bg);
      app.setBackgroundColor?.(bg);
    }
    if (atLeast(app, '7.10')) app.setBottomBarColor?.(bottom);
  } catch {
    // colours are cosmetic
  }
}

/** One-time setup after Telegram.WebApp is ready. */
export function setupTelegramApp(onThemeChanged: () => void): void {
  const app = tgWebApp();
  if (!app) return;
  try {
    // A downward swipe while scrolling a list must not close the wallet in the middle of a send.
    if (atLeast(app, '7.7')) app.disableVerticalSwipes?.();
    app.onEvent?.('themeChanged', onThemeChanged);
  } catch {
    // older clients: nothing to do
  }
}

/** Light or dark as Telegram shows it, or null outside Telegram. */
export function telegramColorScheme(): 'light' | 'dark' | null {
  const s = tgWebApp()?.colorScheme;
  return s === 'light' || s === 'dark' ? s : null;
}

export const TELEGRAM_READY_EVENT = 'cruoto-telegram-ready';

/**
 * Shows Telegram's own Back button while `active` and runs `onBack` when it is pressed
 * (Bot API 6.1+). Outside Telegram it does nothing. Returns a cleanup function.
 */
export function bindTelegramBack(active: boolean, onBack: () => void): () => void {
  const app = tgWebApp();
  const bb = app?.BackButton;
  if (!app || !bb || !atLeast(app, '6.1')) return () => undefined;
  try {
    if (!active) {
      bb.hide();
      return () => undefined;
    }
    bb.onClick(onBack);
    bb.show();
    return () => {
      try {
        bb.offClick(onBack);
        bb.hide();
      } catch {
        /* WebView gone */
      }
    };
  } catch {
    return () => undefined;
  }
}
