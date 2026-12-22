// The vue block editor with the layer's parts behind its own: the
// layer's Blocks, so a block is edited as the site draws it, its Dialog
// for the picker and for a block's form, and its Form, whose fields and
// groups read in the visitor's locale. Its own text, the buttons, the
// dialogs, and the names of a form's two groups, reads in the visitor's
// locale too. The add button under the blocks and the insert button
// between two draw the `add` icon, and a bar's edit and remove buttons
// the `edit` and `delete` icons, each in place of its text, which stays
// the button's accessible name and its `title`. The grip of a block's
// bar draws the `drag` icon, and an
// adapter on offer its own `icon` before its label.
import type { BlockEditorPassthrough } from "@zoobzio/vue/types/components/block-editor";

import Core from "@zoobzio/vue/components/block-editor.vue";

import { h } from "vue";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Blocks from "./blocks";
import Dialog from "./dialog";
import Form from "./form";
import { icon } from "./icon";
import { text, textIn, textSlot } from "./text";

/**
 * The name of an icon-only button of the editor: the message as its
 * accessible name, and as its `title`, so it still says what it does on
 * hover.
 */
const named = (
  key: "blockEditor.add" | "blockEditor.edit" | "blockEditor.remove",
): { "aria-label": string; title: string } => {
  const label = text(key);
  return { "aria-label": label, title: label };
};

export default wrap(Core, {
  // The names of the groups are handed to the form as keys of the
  // contract, which the layer's FormGroup resolves as it renders them.
  props: (props) => ({
    ...props,
    labels: {
      payload: "blockEditor.content",
      draw: "blockEditor.appearance",
      ...props.labels,
    },
  }),
  // The layer's Dialog resolves the texts it is handed, so a part names a
  // key of the contract. The buttons take their names resolved: the layer
  // is a function, so it runs in the render, where `text` may be called.
  pt: (pt) =>
    layer<BlockEditorPassthrough>(pt, {
      blocks: { as: Blocks },
      edit: () => named("blockEditor.edit"),
      remove: () => named("blockEditor.remove"),
      insert: () => named("blockEditor.add"),
      add: named("blockEditor.add"),
      picker: {
        as: Dialog,
        title: "blockEditor.pickerTitle",
        description: "blockEditor.pickerDescription",
      },
      dialog: (held) => ({
        as: Dialog,
        description:
          held.offer.description ?? `blockEditor.${held.mode}Description`,
      }),
      form: () => ({ as: Form }),
    }),
  slots: {
    addLabel: () => [icon("add")],
    insertLabel: () => [icon("add")],
    handle: () => [icon("drag")],
    // An adapter's label and description were resolved as the service
    // was built, so they are drawn as they stand.
    offer: ({ offer }) => [
      ...(offer.icon ? [icon(offer.icon)] : []),
      h(
        "span",
        { class: "f-span f-block-editor-offer-label" },
        typeof offer.label === "string" ? offer.label : offer.type,
      ),
      ...(typeof offer.description === "string"
        ? [
            h(
              "span",
              { class: "f-span f-block-editor-offer-description" },
              offer.description,
            ),
          ]
        : []),
    ],
    editLabel: () => [icon("edit")],
    removeLabel: () => [icon("delete")],
    empty: () => textIn("p", "f-p f-block-editor-empty", "blockEditor.empty"),
    cancelLabel: () => textSlot("blockEditor.cancel"),
    saveLabel: ({ editing }) =>
      textSlot(
        editing?.form?.submitting ? "blockEditor.saving" : "blockEditor.save",
      ),
  },
});
