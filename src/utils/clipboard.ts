/**
 * Copies text and reports whether it worked. navigator.clipboard is missing or refused in some Telegram
 * WebViews (older Android, iframes without permission), so a hidden textarea + execCommand is the fallback.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.top = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Copies and shows `okMessage` or a "could not copy" toast. */
export function copyWithToast(text: string, okMessage: string, failMessage: string, showToast: (m: string) => void): Promise<boolean> {
  return copyText(text).then((ok) => {
    showToast(ok ? okMessage : failMessage);
    return ok;
  });
}
