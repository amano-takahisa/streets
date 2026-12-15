import type { EmojiSpec } from "@streets/core/emoji-maker/spec";
import type { Component, JSX } from "solid-js";
import { useDispatch } from "../ui-events";
import { useEmojiGroups } from "./custom-emojis";
import type { PickerEmoji } from "./emoji-data";
import { EmojiPicker, MakerFooter } from "./lazy-emoji-picker";
import { lastStyle, rememberLastStyle } from "./maker/last-style";
import { createMakerFlow } from "./maker/maker-flow";
import PickerSurface, { type PickerTrigger } from "./PickerSurface";
import { rememberEmoji } from "./recent-emoji";

export type PickerControls = {
  /** 押して開く要素。渡さないときは `anchor` の位置に、`open` で開く。 */
  trigger?: (props: PickerTrigger) => JSX.Element;
  /** トリガーを置かずに開くときの、出す位置と閉じた後にフォーカスを戻す先。 */
  anchor?: () => HTMLElement | undefined;
  /** 外から開くとき（メニューの「リアクションする」など）。渡さなければトリガーで開閉する。 */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const EmojiMakerPicker: Component<
  PickerControls & {
    title: string;
    verb: "send" | "column";
    sending?: boolean;
    onSelect: (emoji: PickerEmoji) => void;
    onMake: (spec: EmojiSpec, shortcode?: string) => void;
  }
> = (props) => {
  const dispatch = useDispatch();
  const customGroups = useEmojiGroups();
  const maker = createMakerFlow();
  return (
    <>
      <PickerSurface
        title={props.title}
        trigger={props.trigger}
        anchor={props.anchor}
        finalFocusEl={props.anchor}
        placement="bottom-start"
        open={props.open}
        onOpenChange={props.onOpenChange}
        onExitComplete={maker.onPickerExitComplete}
      >
        {(close, layout) => (
          <EmojiPicker
            layout={layout}
            customGroups={customGroups()}
            onSelect={(emoji) => {
              rememberEmoji(emoji);
              props.onSelect(emoji);
              close();
            }}
            footer={(query) => (
              <MakerFooter
                layout={layout}
                query={query()}
                verb={props.verb}
                sending={props.sending ?? false}
                lastStyle={lastStyle()}
                onSend={(spec, style) => {
                  rememberLastStyle(style);
                  props.onMake(spec);
                  close();
                }}
                onAdjust={(text, candidate) => {
                  maker.requestAdjust(text, candidate);
                  close();
                }}
              />
            )}
          />
        )}
      </PickerSurface>
      <maker.Dialog
        verb={props.verb}
        sending={props.sending ?? false}
        onSend={(spec, style, submit) => {
          rememberLastStyle(style);
          props.onMake(spec, submit.shortcode);
          if (submit.register) {
            dispatch({
              type: "emoji/add-made",
              spec,
              shortcode: submit.shortcode,
            });
          }
        }}
        onRegister={(spec, shortcode) =>
          dispatch({ type: "emoji/add-made", spec, shortcode })
        }
      />
    </>
  );
};

export default EmojiMakerPicker;
