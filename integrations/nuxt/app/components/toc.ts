// The vue table of contents with NuxtLink under each entry's anchor, and
// its label and each entry's text in the visitor's locale.
import Core from "@zoobzio/vue/components/toc.vue";

import NuxtLink from "#app/components/nuxt-link";
import { wrap } from "@zoobzio/vue/utils/wrap";
import { textOr, textSlot } from "./text";

export default wrap(Core, {
  props: (props) => ({ ...props, label: textOr(props.label, "toc.label") }),
  pt: { link: () => ({ as: NuxtLink }) },
  slots: {
    entry: ({ entry }) => textSlot(entry.text),
  },
});
