import { RE2JS } from "re2js";
import type { NostrEvent } from "../nostr/event";

export const DEFAULT_SEARCH_EXCLUSION = "^[!-~]{30,}$";

export const compileSearchExclusion = (pattern: string) => {
  try {
    // 固定の式だけはブラウザで直接実行し、ユーザーの式はバックトラックしない RE2 に限る。
    const regex =
      pattern === ""
        ? undefined
        : pattern === DEFAULT_SEARCH_EXCLUSION
          ? new RegExp(DEFAULT_SEARCH_EXCLUSION)
          : RE2JS.compile(pattern);
    return {
      pattern,
      excludes: (content: string) => regex?.test(content) ?? false,
    };
  } catch {
    return undefined;
  }
};

// 新着やプロフィール更新で一覧をふるい直しても、同じ投稿の本文は変わらない。
// 式が替わればキャッシュも作り直し、一覧から消えたイベントを保持しない。
export const createEventExclusion = (pattern: string) => {
  const filter = compileSearchExclusion(pattern);
  if (!filter || !pattern) return () => false;
  const results = new WeakMap<Pick<NostrEvent, "content">, boolean>();
  return (event: Pick<NostrEvent, "content">) => {
    const cached = results.get(event);
    if (cached !== undefined) return cached;
    const excluded = filter.excludes(event.content);
    results.set(event, excluded);
    return excluded;
  };
};
