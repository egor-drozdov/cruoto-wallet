/** Tiny helpers for check links, kept free of TON libraries so any module can import them. */
export const CHECK_PREFIX = 'chk_';

/** True when the app was opened from a check link (then nothing is sent to our server). */
export function openedWithCheck(): boolean {
  try {
    const w = (globalThis as unknown as {
      window?: { Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } }; location?: { search?: string } };
    }).window;
    const p = w?.Telegram?.WebApp?.initDataUnsafe?.start_param;
    if (p?.startsWith(CHECK_PREFIX)) return true;
    return /[?&](startapp|tgWebAppStartParam)=chk_/.test(w?.location?.search ?? '');
  } catch {
    return false;
  }
}
