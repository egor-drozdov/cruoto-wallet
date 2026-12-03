/** One-shot hand-over of a prepared transfer to the Send sheet ("Pay me" link, Send from a token page). */
export interface SendDraft {
  /** Token to preselect; TON when missing (pay links are TON only). */
  tokenId?: string;
  to?: string;
  amount?: string;
  memo?: string;
}

let draft: SendDraft | null = null;

export function setSendDraft(d: SendDraft): void {
  draft = d;
}

/** Returns the draft once and clears it. */
export function takeSendDraft(): SendDraft | null {
  const d = draft;
  draft = null;
  return d;
}
