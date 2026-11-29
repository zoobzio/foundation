// The vue block editor with the layer's parts behind its own: the
// layer's Blocks in the preview, so a block is drawn there as the site
// draws it, its Dialog for the picker and for a block's form, and its
// Form, whose fields and groups read in the visitor's locale. Its own
// text, the buttons, the dialogs, and the names of a form's two groups,
// reads in the visitor's locale too. A card's grip draws the `drag` icon,
// and an adapter on offer its own `icon` before its label.
import Core from "@zoobzio/vue/components/block-editor.vue";

import { h } from "vue";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Blocks from "./blocks";
import Dialog from "./dialog";
import Form from "./form";
import { icon } from "./icon";
import { textIn, textSlot } from "./text";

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
  // key of the contract and never calls `text` out of a render.
  pt: {
    blocks: { as: Blocks },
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
  },
  slots: {
    addLabel: () => textSlot("blockEditor.add"),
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
    editLabel: () => textSlot("blockEditor.edit"),
    removeLabel: () => textSlot("blockEditor.remove"),
    empty: () => textIn("p", "f-p f-block-editor-empty", "blockEditor.empty"),
    cancelLabel: () => textSlot("blockEditor.cancel"),
    saveLabel: ({ editing }) =>
      textSlot(
        editing?.form?.submitting ? "blockEditor.saving" : "blockEditor.save",
      ),
  },
});
