import type { NostrEvent } from "../nostr/event";

export const isEncodedNote = (
  event: Pick<NostrEvent, "kind" | "content">,
): boolean => {
  if (event.kind !== 1) return false;
  const text = event.content.trim();
  // 短い英数字の語や識別子も Base64 と区別できないため、長い本文だけに限る。
  return (
    text.length >= 256 &&
    text.length % 4 === 0 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(text)
  );
};
