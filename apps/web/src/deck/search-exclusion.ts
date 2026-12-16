import type { NostrEvent } from "@streets/core/nostr/event";
import {
  DEFAULT_SEARCH_EXCLUSION,
  createEventExclusion,
} from "@streets/core/search/exclusion";
import { createMemo } from "solid-js";
import { createStore } from "solid-js/store";

const legacyKey = "streets.v1.searchExclusion";
const keyFor = (id?: string) =>
  id === undefined ? legacyKey + ".panel" : legacyKey + ".column." + id;

export type SearchExclusion = { enabled: boolean; pattern: string };
const [changes, setChanges] = createStore<
  Record<string, SearchExclusion | undefined>
>({});

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

// 以前の式は残し、スイッチを一度も設定していない場合は適用しない。
const initial = read(legacyKey) ?? DEFAULT_SEARCH_EXCLUSION;
export const searchExclusion = (id?: string): SearchExclusion => {
  const key = keyFor(id);
  return (
    changes[key] ?? {
      enabled: read(key + ".enabled") === "true",
      pattern: read(key) ?? initial,
    }
  );
};

export const createSearchExclusion = (columnId?: () => string) => {
  const excludes = createMemo(() => {
    const setting = searchExclusion(columnId?.());
    return setting.enabled ? createEventExclusion(setting.pattern) : undefined;
  });
  return (event: NostrEvent) => excludes()?.(event) ?? false;
};

export const saveSearchExclusion = (
  id: string | undefined,
  setting: SearchExclusion | undefined,
) => {
  const key = keyFor(id);
  // 検索パネルからカラムを作るとき、store のオブジェクトを共有しない。
  setChanges(key, setting && { ...setting });
  try {
    if (setting === undefined) {
      localStorage.removeItem(key);
      localStorage.removeItem(key + ".enabled");
    } else {
      localStorage.setItem(key, setting.pattern);
      localStorage.setItem(key + ".enabled", String(setting.enabled));
    }
  } catch {
    // 保存できなくても、今の画面には当てる。
  }
};
