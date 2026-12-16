import { columnFacets } from "@streets/core/deck/column-kinds";
import type { ColumnDef } from "@streets/core/deck/deck";
import { defaultShortcode } from "@streets/core/emoji-maker/url";
import { createSignal } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { StaticCustomEmojis } from "../emoji/custom-emojis";
import { previewOf } from "../emoji/maker/preview";
import emojiUrl from "../storybook/emoji-fixture.svg?no-inline";
import { Mediates } from "../ui-events";
import ColumnSettings from "./ColumnSettings";

const custom = {
  shortcode: "neko",
  url: new URL(emojiUrl, location.href).href,
};

const base: ColumnDef = {
  id: "home",
  title: "ホーム",
  source: { kind: "followees", kinds: [1, 6] },
};

const meta = {
  title: "デッキ/カラム設定",
  component: (props: { initial: ColumnDef; stretch?: boolean }) => {
    const [column, setColumn] = createSignal(props.initial);
    return (
      // 変更はデッキの段が保存する。ストーリーでは手元の値に当てて、切り替えた結果を見せる。
      // それ以外（削除など）は Actions パネルへ流す。
      <Mediates
        handle={(event) => {
          if (event.type === "deck/make-column-icon") {
            const shortcode = event.shortcode ?? defaultShortcode(event.spec);
            void previewOf(event.spec).then((preview) => {
              if (preview.type === "image") {
                setColumn((current) => ({
                  ...current,
                  icon: { shortcode, url: preview.src },
                }));
              }
            });
            return true;
          }
          if (event.type !== "deck/patch-column") return false;
          setColumn((current) => ({ ...current, ...event.patch }));
          return true;
        }}
      >
        <StaticCustomEmojis emojis={[custom]}>
          <ColumnSettings
            column={column()}
            signedIn
            facets={columnFacets(column())}
            relayList={{ phase: "missing" }}
            stretch={props.stretch}
          />
        </StaticCustomEmojis>
      </Mediates>
    );
  },
  args: { initial: base },
  argTypes: { initial: { control: false } },
} satisfies Meta<{ initial: ColumnDef; stretch?: boolean }>;

export default meta;
type Story = StoryObj<typeof meta>;

export const 既定: Story = {};

export const カスタム絵文字を設定: Story = {
  args: { initial: { ...base, icon: custom } },
};

/** 複合絵文字を保存し、既定の印へ戻せる。 */
export const 絵文字を設定: Story = {
  args: { initial: { ...base, icon: "👩‍🚀" } },
};

/** 画面の幅いっぱいに広げているとき、幅の px は最小の幅として読ませる。 */
export const 幅を広げているとき: Story = { args: { stretch: true } };

/** スライダーで段にない幅にしたときは、S/M/L のどれも選ばない。 */
export const 段にない幅: Story = {
  args: { initial: { ...base, width: "s", widthPx: 250 } },
};

/** ミュートしている投稿の見せ方を既定から変えると、名前の横に「既定に戻す」が出る。 */
export const ミュートを畳む: Story = {
  args: { initial: { ...base, muted: "fold" } },
};

/** フォローしている人ごとの件数を絞ると、名前の横にその件数が出る。 */
export const 人ごとの件数を絞る: Story = {
  args: { initial: { ...base, postsPerAuthor: 3 } },
};

/** 発言を 1 件ずつの投稿として並べないカラムでは、畳むを選ばせない。 */
export const チャンネル: Story = {
  args: {
    initial: {
      id: "c",
      title: "チャンネル",
      source: { kind: "channel", id: "b".repeat(64) },
    },
  },
};

export const 通知: Story = {
  args: {
    initial: { id: "n", title: "通知", source: { kind: "notifications" } },
  },
};

export const リスト: Story = {
  args: {
    initial: {
      id: "l",
      title: "よく見る人",
      source: { kind: "follow-set", pubkey: "a".repeat(64), identifier: "x" },
    },
  },
};

/** 検索カラムは、探したときと同じ形で条件を変えられる。 */
export const 検索カラム: Story = {
  play: ({ canvasElement }) => {
    canvasElement
      .querySelector<HTMLButtonElement>(
        '[data-scope="collapsible"][data-part="trigger"]',
      )
      ?.click();
  },
  args: {
    initial: {
      id: "s",
      title: "ねこ #nostr",
      source: { kind: "search", query: "ねこ #nostr" },
    },
  },
};

/** タイムスリップは、さかのぼり始める日時を後から変えられる。下に時刻の表示板を置く。 */
export const タイムスリップ: Story = {
  args: {
    initial: {
      id: "t",
      title: "タイムスリップ",
      source: {
        kind: "timeslip",
        kinds: [1, 6],
        until: Math.floor(new Date(2026, 9, 1, 12, 34, 59).getTime() / 1000),
        departed: Math.floor(new Date(2026, 8, 28, 8, 15).getTime() / 1000),
      },
    },
  },
};

export const リレーカラム: Story = {
  args: {
    initial: {
      id: "relay",
      title: "relay.example",
      source: {
        kind: "literal",
        filters: [{ kinds: [1] }],
        relays: ["wss://relay.example/"],
      },
    },
  },
};

export const 変更済み: Story = {
  args: {
    initial: {
      ...base,
      title: "フォロー中",
      width: "l",
      density: "compact",
      show: { replies: false, reposts: false },
    },
  },
};
