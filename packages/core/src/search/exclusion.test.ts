import { expect, it } from "vite-plus/test";
import { compileSearchExclusion, DEFAULT_SEARCH_EXCLUSION } from "./exclusion";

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
