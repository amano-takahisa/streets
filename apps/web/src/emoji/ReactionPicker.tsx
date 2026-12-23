import type { NostrEvent } from "@streets/core/nostr/event";
import type { ReactionInput } from "@streets/core/nostr/reaction";
import type { Component } from "solid-js";
import { useSending } from "../actions-mediator";
import { t } from "../i18n/locale";
import { useDispatch } from "../ui-events";
import type { PickerEmoji } from "./emoji-data";
import EmojiMakerPicker, { type PickerControls } from "./EmojiMakerPicker";

export const reactionInputOf = (emoji: PickerEmoji): ReactionInput =>
  emoji.kind === "unicode"
    ? { type: "text", content: emoji.char }
    : emoji.set
      ? {
          type: "emoji",
          shortcode: emoji.shortcode,
          url: emoji.url,
          set: emoji.set,
        }
      : { type: "emoji", shortcode: emoji.shortcode, url: emoji.url };

/**
 * リアクションに使う絵文字を選ぶ。選んだらそのまま送る —— 確認を挟むほどの
 * 操作ではなく、v0 でも選んだ時点で送っていた。
 */
const ReactionPicker: Component<PickerControls & { target: NostrEvent }> = (
  props,
) => {
  const dispatch = useDispatch();
  // いいねと作った絵文字は同じ鍵で数える（どちらも kind:7 を 1 件送る操作）。
  const sending = useSending(() => ({
    type: "note/react",
    target: props.target,
    input: { type: "text", content: "+" },
  }));
  return (
    <EmojiMakerPicker
      title={t("emoji.picker.react")}
      verb="send"
      trigger={props.trigger}
      anchor={props.anchor}
      open={props.open}
      onOpenChange={props.onOpenChange}
      sending={sending()}
      onSelect={(emoji) =>
        dispatch({
          type: "note/react",
          target: props.target,
          input: reactionInputOf(emoji),
        })
      }
      onMake={(spec, shortcode) =>
        dispatch({
          type: "note/react-made",
          target: props.target,
          spec,
          shortcode,
        })
      }
    />
  );
};

export default ReactionPicker;
