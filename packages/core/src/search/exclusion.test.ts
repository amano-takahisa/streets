import { expect, it } from "vite-plus/test";
import {
  createEventExclusion,
  compileSearchExclusion,
  DEFAULT_SEARCH_EXCLUSION,
} from "./exclusion";

it("既定では空白のない印字可能な ASCII だけの本文を30文字から除く", () => {
  const filter = compileSearchExclusion(DEFAULT_SEARCH_EXCLUSION);
  for (const content of [
    "!".repeat(30),
    "~".repeat(30),
    "aB9+".repeat(61),
    JSON.stringify({ v: 3, iv: "f/4tlDSa29UvJhe+", c: "aB9/".repeat(8192) }),
  ]) {
    expect(filter?.excludes(content)).toBe(true);
  }
  for (const content of [
    "x".repeat(29),
    ...[" ", "猫", "\n", "\t"].map((c) => "x".repeat(30) + c),
  ]) {
    expect(filter?.excludes(content)).toBe(false);
  }
});

it("変更した式だけを本文に適用し、空欄なら長い Base64 も残す", () => {
  const custom = compileSearchExclusion("猫|犬");
  expect(custom?.excludes("子猫です")).toBe(true);
  expect(custom?.excludes("aB9+".repeat(100))).toBe(false);
  expect(compileSearchExclusion("")?.excludes("aB9+".repeat(100))).toBe(false);
});

it("不正な式と RE2 非対応の後方参照を受け付けない", () => {
  expect(compileSearchExclusion("[")).toBeUndefined();
  expect(compileSearchExclusion("(a)\\1")).toBeUndefined();
});

it("同じ投稿は一致・不一致とも一度だけ調べ、式の変更後には判定し直す", () => {
  let reads = 0;
  const post = (text: string) => ({
    get content() {
      reads++;
      return text;
    },
  });
  const cat = post("猫"),
    dog = post("犬");
  const exclude = createEventExclusion("猫");
  expect([cat, dog, cat, dog].map(exclude)).toEqual([true, false, true, false]);
  expect(reads).toBe(2);
  expect(createEventExclusion("犬")(cat)).toBe(false);
  expect(reads).toBe(3);
  expect(createEventExclusion("")(cat)).toBe(false);
  expect(reads).toBe(3);
});
