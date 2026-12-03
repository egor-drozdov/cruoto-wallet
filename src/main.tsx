import './polyfills';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { WalletProvider } from './context/WalletContext';
import './index.css';
import { TELEGRAM_READY_EVENT } from './services/telegramApp';
import { detectInitialLocale, isLocaleCode, loadLocale } from './i18n';

// Register Offline PWA Service Worker with user-controlled update prompt (A2)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        const notifyUpdate = (worker: ServiceWorker) => {
          window.dispatchEvent(new CustomEvent('cruoto-sw-update', { detail: { worker } }));
        };

        if (reg.waiting) {
          notifyUpdate(reg.waiting);
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              notifyUpdate(installing);
            }
          });
        });

        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (refreshing) return;
          refreshing = true;
          window.location.reload();
        });
      })
      .catch(() => undefined);
  });
}

// Conditionally load Telegram WebApp SDK ONLY when opened inside Telegram (A4)
function initTelegramIfPresent() {
  const win = window as unknown as {
    Telegram?: { WebApp?: { ready: () => void; expand: () => void } };
    TelegramWebviewProxy?: unknown;
  };
  const isTelegramContext =
    Boolean(win.Telegram?.WebApp) ||
    Boolean(win.TelegramWebviewProxy) ||
    window.location.search.includes('tgWebAppData') ||
    window.location.hash.includes('tgWebAppData');

  if (!isTelegramContext) return;

  const boot = () => {
    try {
      win.Telegram?.WebApp?.ready();
      win.Telegram?.WebApp?.expand();
      // Lets the app paint Telegram's bars and follow its theme once the SDK is in place.
      window.dispatchEvent(new Event(TELEGRAM_READY_EVENT));
    } catch {
      // Ignore outside Telegram
    }
  };

  if (win.Telegram?.WebApp) {
    boot();
  } else {
    const script = document.createElement('script');
    script.src = 'https://telegram.org/js/telegram-web-app.js';
    script.async = true;
    script.onload = boot;
    document.head.appendChild(script);
  }
}

initTelegramIfPresent();

// Load the saved (or detected) language before the first paint, so the app never flashes English.
function startupLocale() {
  try {
    const saved = JSON.parse(localStorage.getItem('cruoto_settings_v1') || '{}').locale;
    if (isLocaleCode(saved)) return saved;
  } catch {
    // no settings yet
  }
  return detectInitialLocale();
}

const render = () =>
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <WalletProvider>
        <App />
      </WalletProvider>
    </React.StrictMode>
  );

loadLocale(startupLocale()).then(render, render);
