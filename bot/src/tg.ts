/** Thin Telegram Bot API client. */
export class TgApi {
  constructor(private token: string) {}
  async call<T = unknown>(method: string, params: Record<string, unknown>): Promise<{ ok: boolean; result?: T; description?: string }> {
    const r = await fetch(`https://api.telegram.org/bot${this.token}/${method}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params),
    });
    return (await r.json().catch(() => ({ ok: false }))) as { ok: boolean; result?: T; description?: string };
  }
  /** true = member, false = not a member, null = could not check (bot not admin, bad chat, network). */
  async isMember(chat: string, userId: number): Promise<boolean | null> {
    const r = await this.call<{ status: string; is_member?: boolean }>('getChatMember', { chat_id: chat, user_id: userId });
    if (!r.ok || !r.result) return null;
    const s = r.result.status;
    return s === 'creator' || s === 'administrator' || s === 'member' || (s === 'restricted' && r.result.is_member === true);
  }
  async sendMessage(chatId: number, text: string, extra: Record<string, unknown> = {}) {
    return this.call('sendMessage', { chat_id: chatId, parse_mode: 'HTML', text, ...extra });
  }
  async getUserGifts(userId: number, offset: string, limit = 100) {
    return this.call<import('./gifts').TgOwnedGifts>('getUserGifts', { user_id: userId, offset, limit });
  }
  async getFilePath(fileId: string): Promise<string | null> {
    const r = await this.call<{ file_path?: string }>('getFile', { file_id: fileId });
    return r.ok ? r.result?.file_path ?? null : null;
  }
  /** Sends a small text file to a chat (multipart upload, no storage on our side). */
  async sendDocument(chatId: number, fileName: string, content: string, caption: string) {
    const form = new FormData();
    form.set('chat_id', String(chatId));
    form.set('caption', caption);
    form.set('document', new Blob([content], { type: 'application/octet-stream' }), fileName);
    const r = await fetch(`https://api.telegram.org/bot${this.token}/sendDocument`, { method: 'POST', body: form });
    return (await r.json().catch(() => ({ ok: false }))) as { ok: boolean; description?: string; error_code?: number };
  }
  /** Sets the bot's own profile photo (JPEG). Every call adds a new photo, so call it only when the logo changes. */
  async setMyProfilePhoto(jpeg: Uint8Array) {
    const form = new FormData();
    form.set('photo', JSON.stringify({ type: 'static', photo: 'attach://logo' }));
    form.set('logo', new Blob([jpeg as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }), 'logo.jpg');
    const r = await fetch(`https://api.telegram.org/bot${this.token}/setMyProfilePhoto`, { method: 'POST', body: form });
    return (await r.json().catch(() => ({ ok: false }))) as { ok: boolean; description?: string };
  }
  fileUrl(path: string) { return `https://api.telegram.org/file/bot${this.token}/${path}`; }
}
