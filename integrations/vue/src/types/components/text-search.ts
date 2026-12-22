import type { Text } from "@zoobzio/kit";
import type { Passthrough, PT } from "../passthrough";
import type { Service as Query } from "@zoobzio/query";
import type { HTMLAttributes, InputHTMLAttributes, VNode } from "vue";

/**
 * What a search over a query is drawn as: `query`, the autocomplete,
 * which composes filters and free text as chips, or `text`, a plain
 * input that searches the free text as it is typed.
 */
export type SearchMode = "query" | "text";

/**
 * The parts of the text search that accept passthrough: `root` is the
 * element around the input, and `input` the input itself.
 */
export type TextSearchPassthrough = {
  root: Passthrough<HTMLAttributes>;
  input: Passthrough<InputHTMLAttributes>;
};

/**
 * Props of the text search: the headless query service plus passthrough.
 * The component owns what is typed until it is committed: `delay` is how
 * long, in milliseconds, the typing must rest before it is, and Enter
 * commits at once. The query owns the clauses: the text is its text
 * literal, and the filters it holds are left as they are.
 */
export type TextSearchProps = {
  service: Query;
  placeholder?: Text;
  disabled?: boolean;
  delay?: number;
  pt?: PT<TextSearchPassthrough>;
};

/**
 * The text search view model, served to `defineExpose` and the slots.
 * `text` is what is typed, committed or not.
 */
export type TextSearchContext = {
  service: Query;
  text: string;
  placeholder: string;
  disabled?: boolean;
  el: HTMLDivElement | null;
  settings: TextSearchPassthrough;
};

/**
 * Slots of the text search, named as the autocomplete's are, so one set
 * of slots dresses either: `inputPrepend` leads the input, `inputAppend`
 * trails it, and `input` replaces it. Each receives the context.
 */
export type TextSearchSlots = {
  inputPrepend?: (props: TextSearchContext) => VNode[];
  input?: (props: TextSearchContext) => VNode[];
  inputAppend?: (props: TextSearchContext) => VNode[];
};
