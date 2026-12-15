import type { ColumnDef } from "@streets/core/deck/deck";
import { type Component, Show, createSignal } from "solid-js";
import { columnView } from "../columns/column-views";
import { useProfile } from "../note/use-profile";
import Avatar from "../ui/Avatar";

/**
 * カラムの印。ユーザーのカラムはその人のアイコンにする —— 人のカラムを
 * いくつも足すと、同じ人形の印が並んで見分けが付かない。
 */
const ColumnIcon: Component<{
  column: ColumnDef;
  /** 記号のアイコンの大きさと色（`size-5.5` など）。 */
  class: string;
  /** 人のアイコンの大きさと角（`size-6 rounded-1.5` など）。 */
  avatarClass: string;
}> = (props) => {
  const [failedUrl, setFailedUrl] = createSignal<string>();
  const icon = () => {
    const value = props.column.icon;
    return typeof value === "object" && value.url === failedUrl()
      ? undefined
      : value;
  };
  const person = () =>
    columnView(props.column.source).avatar?.(props.column.source);
  const profile = useProfile(person);
  return (
    <Show
      when={icon()}
      keyed
      fallback={
        <Show
          when={person()}
          fallback={
            <span
              class={`${columnView(props.column.source).meta(props.column.source).icon} ${props.class}`}
              aria-hidden="true"
            />
          }
        >
          {(pubkey) => (
            <Avatar
              pubkey={pubkey()}
              picture={profile()?.picture}
              class={props.avatarClass}
            />
          )}
        </Show>
      }
    >
      {(value) =>
        typeof value === "string" ? (
          <span
            class={`grid shrink-0 place-items-center text-body ${props.class}`}
            aria-hidden="true"
          >
            {value}
          </span>
        ) : (
          <img
            src={value.url}
            alt={`:${value.shortcode}:`}
            class={`shrink-0 object-contain ${props.class}`}
            draggable={false}
            data-no-touch-menu
            referrerpolicy="no-referrer"
            onError={() => setFailedUrl(value.url)}
          />
        )
      }
    </Show>
  );
};

export default ColumnIcon;
