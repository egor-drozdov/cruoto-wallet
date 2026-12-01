import { parseStartParam } from '../../services/referral';

export const REFERRED_BY_KEY = 'cruoto_referred_by_v1';

/** Picks the start parameter from Telegram, or from the query string (browser testing). */
export function pickStartParam(tgParam: string | undefined | null, search: string): string | null {
  if (tgParam) return tgParam;
  try {
    const q = new URLSearchParams(search);
    return q.get('tgWebAppStartParam') || q.get('startapp');
  } catch {
    return null;
  }
}

/** Plain text for display: control chars removed, at most 32 characters. */
export function cleanName(name: string): string {
  // eslint-disable-next-line no-control-regex
  return name.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 32);
}

/**
 * Returns the invite to show once, and remembers the referral code locally.
 * Null when there is no valid parameter or an invite was already handled.
 */
export function takeInvite(): { code: string; name: string } | null {
  try {
    if (localStorage.getItem(REFERRED_BY_KEY)) return null;
  } catch {
    return null;
  }
  const w = window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } } };
  const parsed = parseStartParam(pickStartParam(w.Telegram?.WebApp?.initDataUnsafe?.start_param, window.location.search));
  if (!parsed) return null;
  const name = cleanName(parsed.name);
  try {
    localStorage.setItem(REFERRED_BY_KEY, JSON.stringify({ code: parsed.code, name, at: Date.now() }));
  } catch {
    // storage unavailable: still show the sheet once for this session
  }
  return { code: parsed.code, name };
}
