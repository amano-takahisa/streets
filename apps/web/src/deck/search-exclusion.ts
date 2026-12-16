import {
  compileSearchExclusion,
  DEFAULT_SEARCH_EXCLUSION,
} from "@streets/core/search/exclusion";
import { createSignal } from "solid-js";

const key = "streets.v1.searchExclusion";

const read = () => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const initial =
  compileSearchExclusion(read() ?? DEFAULT_SEARCH_EXCLUSION) ??
  compileSearchExclusion(DEFAULT_SEARCH_EXCLUSION);
const [filter, setFilter] = createSignal(initial);
export const searchExclusion = () => filter()?.pattern ?? "";
export const excludedByPattern = (content: string) =>
  filter()?.excludes(content) ?? false;

export const saveSearchExclusion = (
  next: NonNullable<ReturnType<typeof compileSearchExclusion>>,
) => {
  setFilter(next);
  try {
    localStorage.setItem(key, next.pattern);
  } catch {
    // 保存できなくても、今の画面には当てる。
  }
};
