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
  fileUrl(path: string) { return `https://api.telegram.org/file/bot${this.token}/${path}`; }
}
