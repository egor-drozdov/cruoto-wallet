/** One-shot hand-over of a prepared transfer (from a "Pay me" link) to the Send sheet. */
export interface SendDraft {
  to: string;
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
