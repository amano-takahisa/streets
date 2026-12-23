import { createEffect, onCleanup } from "solid-js";

/**
 * ブラウザの「戻る」で、開いている UI（モーダル・パネル・ドロワー）を一番手前から
 * 閉じる。閉じ方は画面ごとの「×」と同じで、`close` に渡した関数を呼ぶだけ。
 *
 * 各 UI は開いたときに同じ URL の履歴を 1 つ積む。ブラウザの履歴を正にするので、
 * 「×」や Escape で閉じたときも、その履歴を戻して消す。閉じる要求が断られた
 * （プロフィールの書きかけなど）ときは、開いている状態に合わせて履歴を積み直す。
 *
 * 表示と履歴が食い違わないよう、積む・戻すは下の 1 か所にまとめる。ブラウザの
 * 「進む」で閉じた UI の履歴へ入ったときは、その場で戻して表示に合わせる。
 */

type Layer = {
  /** 履歴に書く印。開くたびに作り直す。 */
  token: string;
  /** 「×」と同じ閉じ方。断られたら開いたままにする。 */
  close: () => void;
};

const EXIT = "streets:exit";
type ExitConfirmation = { confirm: () => boolean; onCloseBlocked: () => void };
let exitConfirmation: ExitConfirmation | undefined;

// popstate は移動後に届く。最初の画面の直前にだけ確認用の履歴を置き、
// 一時カラムなどルーターが積んだ履歴はそのまま戻れるようにする。
export const enableExitConfirmation = (options: ExitConfirmation) => {
  if (!navigator.maxTouchPoints) return;
  exitConfirmation = options;
  if (history.state?.[EXIT] === "active") return;
  const state = history.state;
  // 戻った時点の length には、閉じたパネルの「進む」履歴も含まれる。
  const start = history.length === 1 ? "first" : "start";
  history.replaceState({ ...state, [EXIT]: start }, "");
  history.pushState({ ...state, [EXIT]: "active" }, "");
};

const KEY = "streets:back";

const layers: Layer[] = [];
let queued = false;
// 履歴を戻している間は、その popstate を利用者の「戻る」として扱わない。
let navigating = false;

const tokensOf = (state: unknown): string[] => {
  if (typeof state !== "object" || state === null) return [];
  const value = (state as Record<string, unknown>)[KEY];
  return Array.isArray(value)
    ? value.filter((token): token is string => typeof token === "string")
    : [];
};

const stateWithoutTokens = (state: unknown): Record<string, unknown> => {
  const next: Record<string, unknown> =
    typeof state === "object" && state !== null
      ? { ...(state as Record<string, unknown>) }
      : {};
  delete next[KEY];
  return next;
};

const commonPrefix = (left: string[], right: string[]): number => {
  let index = 0;
  while (index < left.length && left[index] === right[index]) index += 1;
  return index;
};

const queueSync = () => {
  if (queued) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    sync();
  });
};

/**
 * いまの履歴の印と、開いている UI の並びを合わせる。
 * 足りない分は積み、余分な分は戻る。閉じる途中で開き直されたときも、ここで揃う。
 */
const sync = () => {
  if (navigating) return;
  const desired = layers.map((layer) => layer.token);
  const current = tokensOf(history.state);
  const common = commonPrefix(desired, current);
  if (common === desired.length && common === current.length) return;
  if (common === current.length) {
    // いまの履歴は開いている並びの先頭と一致する。残りを 1 枚ずつ積む。
    const base = stateWithoutTokens(history.state);
    for (let index = current.length; index < desired.length; index += 1) {
      history.pushState(
        { ...base, [KEY]: desired.slice(0, index + 1) },
        "",
        location.href,
      );
    }
    return;
  }
  if (
    desired.length === current.length &&
    (common > 0 || current.length <= 1)
  ) {
    // 同じ段数で中身だけ入れ替わった（パネルから設定を開いた、など）。
    // 下の履歴が同じ並びを指しているので、その場で印を書き換えれば足りる。
    history.replaceState(
      { ...stateWithoutTokens(history.state), [KEY]: desired },
      "",
      location.href,
    );
    return;
  }
  // いまの履歴のうち、開いている並びに無い分まで戻る。戻った先でまた sync する。
  navigating = true;
  history.go(-(current.length - common));
};

const onPopState = (event: PopStateEvent) => {
  if (navigating) {
    // 自分で戻した分。表示はもう閉じているので、閉じ直さない。
    navigating = false;
    queueSync();
    return;
  }
  const exit = event.state?.[EXIT];
  if (exitConfirmation && (exit === "start" || exit === "first")) {
    if (!layers.length && exitConfirmation.confirm()) {
      if (exit === "start") {
        history.back();
        return;
      }
      window.close();
      if (window.closed) return;
      exitConfirmation.onCloseBlocked();
    }
    history.pushState({ ...event.state, [EXIT]: "active" }, "");
  }
  const target = tokensOf(event.state);
  const desired = layers.map((layer) => layer.token);
  const common = commonPrefix(target, desired);
  // 戻った先に残っている UI より手前を閉じる。断られた段は開いたまま残る。
  for (const layer of layers.slice(common).reverse()) {
    if (layers.includes(layer)) layer.close();
  }
  queueSync();
};

const register = (close: () => void): Layer => {
  const layer: Layer = { token: crypto.randomUUID(), close };
  layers.push(layer);
  queueSync();
  return layer;
};

const unregister = (layer: Layer) => {
  const index = layers.indexOf(layer);
  if (index < 0) return;
  layers.splice(index, 1);
  queueSync();
};

/**
 * 開いている間だけ履歴を積む。`open` が false になったら（閉じる動きの間も）、
 * その分の履歴を戻す。
 */
export const useBackDismiss = (options: {
  open: () => boolean;
  /** その UI の「×」と同じ閉じ方。断られたら開いたままにする。 */
  close: () => void;
}): void => {
  let layer: Layer | undefined;
  createEffect(() => {
    const open = options.open();
    if (open && !layer) {
      layer = register(() => options.close());
      return;
    }
    if (!open && layer) {
      unregister(layer);
      layer = undefined;
    }
  });
  onCleanup(() => {
    if (!layer) return;
    unregister(layer);
    layer = undefined;
  });
};

if (typeof window !== "undefined") {
  window.addEventListener("popstate", onPopState);
  // 再読み込みすると、開いていた UI は閉じた状態で始まる。印だけ残った履歴を
  // そのままにすると、最初の「戻る」が空振りするので、普通の履歴に戻す。
  const stale = tokensOf(history.state);
  if (stale.length > 0) {
    history.replaceState(stateWithoutTokens(history.state), "", location.href);
  }
}
