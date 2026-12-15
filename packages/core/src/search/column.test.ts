import { expect, it } from "vite-plus/test";
import { isEncodedNote } from "./column";

const encoded = "aB9+".repeat(63) + "YQ==";

it("長い Base64 だけの投稿をパディングの有無によらず除く", () => {
  expect(isEncodedNote({ kind: 1, content: encoded })).toBe(true);
  expect(
    isEncodedNote({ kind: 1, content: "  " + "aB9/".repeat(64) + "\n" }),
  ).toBe(true);
});

it("短い語、説明付き、長さやパディングが不正な本文、別の kind は残す", () => {
  for (const content of [
    "test",
    encoded.slice(4),
    "写真 " + encoded,
    encoded + "a",
    encoded + "abcd",
  ]) {
    expect(isEncodedNote({ kind: 1, content })).toBe(false);
  }
  expect(isEncodedNote({ kind: 20, content: encoded })).toBe(false);
});
