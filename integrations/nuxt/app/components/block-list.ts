// The vue list block with NuxtLink under each entry's title and under the
// block's call to action, whose label reads in the visitor's locale, and
// the app's own prose under a body that is rich text. Where it is edited,
// a body is written in the layer's editor, with its icon toolbar.
import type { BlockListPassthrough } from "@zoobzio/vue/types/components/block-list";

import Core from "@zoobzio/vue/components/block-list.vue";

import NuxtLink from "#app/components/nuxt-link";
import { Prose } from "#components";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Editor from "./editor";
import { textSlot } from "./text";

export default wrap(Core, {
  pt: (pt) =>
    layer<BlockListPassthrough>(pt, {
      link: () => ({ as: NuxtLink }),
      body: () => ({ as: Prose }),
      action: { as: NuxtLink },
      editor: () => ({ as: Editor }),
    }),
  slots: {
    actionLabel: ({ action }) => (action ? textSlot(action.label) : []),
  },
});
