import type { Page } from "@playwright/test";
import { expect, test } from "../src/fixtures";
import { type User, createUser } from "../src/users";

// 触る端末にする。狭い画面は、ログインの流れが終わってからに切り替える
// （ログインの入口は広い画面の並びで確かめる）。
test.use({ hasTouch: true });

const openSettings = async (page: Page) => {
  await page.getByRole("button", { name: "メニューを開く" }).click();
  await page.getByRole("button", { name: "設定", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "設定" })).toBeVisible();
};

test("モーダルを戻るで閉じ、URL を変えない", async ({
  page,
  openApp,
  signIn,
}) => {
  await openApp();
  await signIn();
  await page.setViewportSize({ width: 390, height: 844 });
  const url = page.url();

  await openSettings(page);
  await page.goBack();

  await expect(page.getByRole("dialog", { name: "設定" })).toBeHidden();
  expect(page.url()).toBe(url);
});

test("パネルを戻るで閉じる", async ({ page, openApp, signIn }) => {
  await openApp();
  await signIn();
  await page.setViewportSize({ width: 390, height: 844 });
  const url = page.url();

  await page.getByRole("button", { name: "メニューを開く" }).click();
  await page.getByRole("button", { name: "カラムを追加", exact: true }).click();
  const panel = page.getByRole("heading", { name: /にカラムを追加$/ });
  await expect(panel).toBeVisible();

  await page.goBack();

  await expect(panel).toBeHidden();
  expect(page.url()).toBe(url);
});

test("重ねたパネルは戻るで手前から 1 枚ずつ閉じる", async ({
  page,
  openApp,
  signIn,
}) => {
  await openApp();
  await signIn();
  await page.setViewportSize({ width: 390, height: 844 });

  await page.getByRole("button", { name: "投稿パネルを開く" }).click();
  const compose = page.getByRole("heading", { name: "投稿する" });
  await expect(compose).toBeVisible();

  await page.getByRole("button", { name: "絵文字を挿入" }).click();
  const picker = page.getByRole("dialog", { name: "絵文字を挿入" });
  await expect(picker).toBeVisible();

  await page.goBack();
  await expect(picker).toBeHidden();
  await expect(compose).toBeVisible();

  await page.goBack();
  await expect(compose).toBeHidden();
});

const noteFor = async (me: User, content: string) => {
  const alice = await createUser("alice");
  await alice.post({ kind: 1, content });
  await me.post({ kind: 3, tags: [["p", alice.pubkey]] });
};

test("× や Escape で閉じた UI の履歴を残さない", async ({
  page,
  me,
  openApp,
  signIn,
}) => {
  const text = `戻るのテスト ${Date.now()}`;
  await noteFor(me, text);
  await openApp();
  await signIn();
  await page.setViewportSize({ width: 390, height: 844 });

  await page.getByRole("button", { name: "投稿パネルを開く" }).click();
  const compose = page.getByRole("heading", { name: "投稿する" });
  await expect(compose).toBeVisible();

  // Escape でシートを閉じる。この履歴が残ると、次の戻るが空振りする。
  await page.getByRole("button", { name: "絵文字を挿入" }).click();
  const picker = page.getByRole("dialog", { name: "絵文字を挿入" });
  await expect(picker).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(picker).toBeHidden();

  await page.goBack();
  await expect(compose).toBeHidden();

  // 重ねたカラム（下）の上にパネル（上）を開き、「×」で上のパネルだけを閉じる。
  // その直後の戻るで、下のカラムが 1 回で閉じる（空の履歴を挟まない）。
  const article = page.getByRole("article").filter({ hasText: text });
  await article.getByRole("button", { name: "alice", exact: true }).click();
  const closeStack = page.getByRole("button", {
    name: "重ねた表示を閉じる",
  });
  await expect(closeStack).toBeVisible();

  await page.getByRole("button", { name: "メニューを開く" }).click();
  await page.getByRole("button", { name: "カラムを追加", exact: true }).click();
  const panel = page.getByRole("region", { name: /にカラムを追加$/ });
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "閉じる", exact: true }).click();
  await expect(panel).toBeHidden();

  await page.goBack();
  await expect(closeStack).toBeHidden();
});

test("進むで閉じた UI と履歴が食い違わない", async ({
  page,
  openApp,
  signIn,
}) => {
  await openApp();
  await signIn();
  await page.setViewportSize({ width: 390, height: 844 });

  await openSettings(page);
  await page.goBack();
  const dialog = page.getByRole("dialog", { name: "設定" });
  await expect(dialog).toBeHidden();

  await page.evaluate(() => history.forward());
  await expect(dialog).toBeHidden();
  await expect(
    page.getByRole("button", { name: "メニューを開く" }),
  ).toBeVisible();
});

test("プロフィールの書きかけがある間は戻るで閉じず、案内を出す", async ({
  page,
  openApp,
  signIn,
}) => {
  await openApp();
  await signIn();
  await page.setViewportSize({ width: 390, height: 844 });

  await openSettings(page);
  const name = page.getByLabel("表示名");
  await name.fill(`書きかけ ${Date.now()}`);

  await page.goBack();
  await expect(
    page.getByText(
      "保存していない変更があります。保存するか、元に戻してから閉じてください",
    ),
  ).toBeVisible();
  await expect(page.getByRole("dialog", { name: "設定" })).toBeVisible();

  // 取り消してからは、戻る 1 回で閉じられる。
  await page.getByRole("button", { name: "元に戻す" }).click();
  await page.goBack();
  await expect(page.getByRole("dialog", { name: "設定" })).toBeHidden();
});

test("再読み込みしても、戻るで下の画面を閉じない", async ({
  page,
  openApp,
  signIn,
}) => {
  await openApp();
  await signIn();
  await page.setViewportSize({ width: 390, height: 844 });

  await openSettings(page);
  await page.reload();
  await expect(page.getByRole("dialog", { name: "設定" })).toBeHidden();

  // 再読み込みで閉じた UI の履歴が残っていても、戻るで表示が崩れない。
  await page.goBack();
  await expect(
    page.getByRole("button", { name: "メニューを開く" }),
  ).toBeVisible();
});

test("最後の戻るを取り消してから、もう一度戻って Streets を離れる", async ({
  page,
  openApp,
  signIn,
}) => {
  await page.goto("about:blank#before");
  await openApp();
  await signIn();
  await page.setViewportSize({ width: 390, height: 844 });
  const url = page.url();
  const messages: string[] = [];
  page.on("dialog", async (dialog) => {
    // 終了を承認した後に、未保存の書き込みなどでブラウザも離脱を確認することがある。
    if (messages.length === 2 && dialog.type() === "beforeunload") {
      await dialog.accept();
      return;
    }
    messages.push(dialog.message());
    if (messages.length === 1) await dialog.dismiss();
    else await dialog.accept();
  });
  await page.goBack();
  await expect.poll(() => messages.length).toBe(1);
  expect(page.url()).toBe(url);
  await openSettings(page);
  await page.goBack();
  await expect(page.getByRole("dialog", { name: "設定" })).toBeHidden();
  expect(messages).toEqual(["Streets を閉じますか？"]);
  await page.goBack();
  await expect(page).toHaveURL("about:blank#before");
  expect(messages).toEqual([
    "Streets を閉じますか？",
    "Streets を閉じますか？",
  ]);
});
