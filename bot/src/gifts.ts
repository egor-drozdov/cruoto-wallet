/** Maps Bot API OwnedGifts (getUserGifts) to the compact list used by the wallet. Pure, tested with a fixture. */

interface TgSticker { file_id: string; emoji?: string; is_animated?: boolean; is_video?: boolean; thumbnail?: { file_id: string } }
interface TgGift { id: string; sticker?: TgSticker; star_count?: number; total_count?: number }
interface TgUnique {
  gift_id?: string; base_name?: string; name: string; number?: number;
  model?: { name: string; sticker?: TgSticker }; symbol?: { name: string }; backdrop?: { name: string };
  is_from_blockchain?: boolean; is_burned?: boolean;
}
export interface TgOwnedGift {
  type: 'regular' | 'unique';
  gift?: TgGift | TgUnique;
  send_date?: number;
  was_refunded?: boolean;
  unique_gift_number?: number;
}
export interface TgOwnedGifts { total_count?: number; gifts?: TgOwnedGift[]; next_offset?: string }

export interface GiftItem {
  id: string;
  type: 'regular' | 'unique';
  isUnique: boolean;
  title: string;
  emoji?: string;
  /** Static preview (webp thumbnail) through the signed proxy; absent when Telegram gave no thumbnail. */
  imageUrl?: string;
  starCount?: number;
  number?: number;
  model?: string;
  symbol?: string;
  backdrop?: string;
  isFromBlockchain?: boolean;
  /** Public Telegram page of the unique gift. The Bot API does not expose the TON NFT address. */
  nftName?: string;
  sendDate?: number;
}

/** `signUrl(fileId)` returns the proxy URL for a sticker thumbnail. */
export function mapOwnedGifts(list: TgOwnedGift[], signUrl: (fileId: string) => string): GiftItem[] {
  const out: GiftItem[] = [];
  list.forEach((o, i) => {
    if (o.was_refunded) return;
    if (o.type === 'unique') {
      const g = o.gift as TgUnique | undefined;
      if (!g || g.is_burned) return;
      const st = g.model?.sticker;
      const thumb = st?.thumbnail?.file_id;
      out.push({
        id: `u:${g.name}`,
        type: 'unique',
        isUnique: true,
        title: g.base_name || g.name,
        emoji: st?.emoji,
        imageUrl: thumb ? signUrl(thumb) : undefined,
        number: g.number,
        model: g.model?.name,
        symbol: g.symbol?.name,
        backdrop: g.backdrop?.name,
        isFromBlockchain: g.is_from_blockchain || undefined,
        nftName: g.name,
        sendDate: o.send_date,
      });
    } else if (o.type === 'regular') {
      const g = o.gift as TgGift | undefined;
      if (!g) return;
      const thumb = g.sticker?.thumbnail?.file_id;
      out.push({
        id: `r:${g.id}:${o.send_date ?? 0}:${i}`,
        type: 'regular',
        isUnique: false,
        title: g.sticker?.emoji ? `${g.sticker.emoji} gift` : 'Gift',
        emoji: g.sticker?.emoji,
        imageUrl: thumb ? signUrl(thumb) : undefined,
        starCount: g.star_count,
        number: o.unique_gift_number,
        sendDate: o.send_date,
      });
    }
  });
  return out;
}
