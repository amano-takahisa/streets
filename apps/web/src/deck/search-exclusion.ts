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
const [changes, setChanges] = createStore<Record<string, string | undefined>>(
  {},
);

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

// 旧設定は変更せず、個別に設定していない既存カラムの初期値として残す。
const initial = read(legacyKey) ?? DEFAULT_SEARCH_EXCLUSION;
export const searchExclusion = (id?: string) => {
  const key = keyFor(id);
  return changes[key] ?? read(key) ?? initial;
};

export const createSearchExclusion = (columnId?: () => string) => {
  const pattern = createMemo(() => searchExclusion(columnId?.()));
  const excludes = createMemo(() => createEventExclusion(pattern()));
  return (event: NostrEvent) => excludes()(event);
};

export const saveSearchExclusion = (
  id: string | undefined,
  pattern: string | undefined,
) => {
  const key = keyFor(id);
  setChanges(key, pattern);
  try {
    if (pattern === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, pattern);
  } catch {
    // 保存できなくても、今の画面には当てる。
  }
};
