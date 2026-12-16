import {
  compileSearchExclusion,
  DEFAULT_SEARCH_EXCLUSION,
} from "@streets/core/search/exclusion";
import {
  useContext,
  createMemo,
  createSignal,
  createUniqueId,
  Show,
} from "solid-js";
import { t } from "../i18n/locale";
import IconButton from "../ui/IconButton";
import StorageHint from "../ui/StorageHint";
import Switch from "../ui/Switch";
import { textInputClass, invalidTextInputClass } from "../ui/TextField";
import { saveSearchExclusion, searchExclusion } from "./search-exclusion";
import { SettingsColumnId } from "./settings-column-id";

const SearchExclusionField = () => {
  const columnId = useContext(SettingsColumnId);
  const id = createUniqueId();
  const [draft, setDraft] = createSignal<string>();
  const setting = createMemo(() => searchExclusion(columnId?.()));
  const value = () => draft() ?? setting().pattern;
  const compiled = createMemo(() =>
    setting().enabled ? compileSearchExclusion(value()) : undefined,
  );
  const commit = () => {
    const next = compiled();
    if (!next) return;
    saveSearchExclusion(columnId?.(), { enabled: true, pattern: next.pattern });
    setDraft(undefined);
  };
  return (
    <div class="flex flex-col gap-1" data-search-exclusion>
      <Switch
        label={t("deck.searchForm.enablePattern")}
        aside={<StorageHint scope="device" />}
        checked={setting().enabled}
        onChange={(enabled) => {
          setDraft(undefined);
          saveSearchExclusion(columnId?.(), { ...setting(), enabled });
        }}
      />
      <Show when={setting().enabled}>
        <div class="flex items-center gap-1">
          <label for={id} class="c-secondary font-600 text-caption">
            {t("deck.searchForm.pattern")}
          </label>

          <Show when={value() !== DEFAULT_SEARCH_EXCLUSION}>
            <IconButton
              size="sm"
              icon="i-material-symbols:restart-alt-rounded"
              label={t("deck.searchForm.resetPattern")}
              onClick={() => {
                setDraft(DEFAULT_SEARCH_EXCLUSION);
                commit();
              }}
            />
          </Show>
        </div>
        <input
          id={id}
          class={compiled() ? textInputClass : invalidTextInputClass}
          spellcheck={false}
          autocomplete="off"
          value={value()}
          aria-invalid={!compiled()}
          aria-describedby={id + "-hint"}
          onInput={(event) => setDraft(event.currentTarget.value)}
          onChange={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.isComposing) {
              event.preventDefault();
              commit();
            }
          }}
        />
        <p
          id={id + "-hint"}
          class={
            compiled() ? "c-secondary text-caption" : "c-danger text-caption"
          }
        >
          {compiled()
            ? columnId
              ? t("deck.searchForm.columnPatternHint")
              : t("deck.searchForm.patternHint")
            : t("deck.searchForm.patternError")}
        </p>
      </Show>
    </div>
  );
};
export default SearchExclusionField;
