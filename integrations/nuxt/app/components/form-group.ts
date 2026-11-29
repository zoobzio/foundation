// The vue form group with the layer's FormField rendering each field
// under it and this wrapper rendering each group inside it, and the
// group's text in the visitor's locale: its legend and hint through their
// slots.
import type { Component } from "vue";

import Core from "@zoobzio/vue/components/form-group.vue";

import { textSlot } from "./text";
import { wrap } from "@zoobzio/vue/utils/wrap";
import FormField from "./form-field";

// The wrapper names itself behind its own `group` part. The getter's
// return type keeps the wrapper's type out of its own inference.
const self = (): Component => FormGroup;

const FormGroup = wrap(Core, {
  pt: {
    field: () => ({ as: FormField }),
    group: () => ({ as: self() }),
  },
  slots: {
    legendText: ({ field }) => textSlot(field.label),
    groupHintText: ({ field }) => (field.hint ? textSlot(field.hint) : []),
  },
});

export default FormGroup;
