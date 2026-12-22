// The vue cards block with NuxtLink under each card's title and under the
// block's call to action, whose label reads in the visitor's locale, and
// the app's own prose under a body that is rich text. Where it is edited,
// a body is written in the layer's editor, with its icon toolbar, and a
// card's picture is named with the layer's media input, each label in the
// visitor's locale.
import type { BlockCardsPassthrough } from "@zoobzio/vue/types/components/block-cards";

import Core from "@zoobzio/vue/components/block-cards.vue";

import NuxtLink from "#app/components/nuxt-link";
import { Prose } from "#components";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import BlockMediaInput from "./block-media-input";
import Editor from "./editor";
import { text, textIn, textSlot } from "./text";

export default wrap(Core, {
  // The layer is a function, so it runs in the render, where `text` may
  // be called.
  pt: (pt) =>
    layer<BlockCardsPassthrough>(pt, {
      link: () => ({ as: NuxtLink }),
      body: () => ({ as: Prose }),
      action: { as: NuxtLink },
      editor: () => ({ as: Editor }),
      mediaTrigger: (item) => ({
        "aria-label": text(item.media ? "blockMedia.change" : "blockMedia.add"),
      }),
      mediaInput: () => ({ as: BlockMediaInput }),
    }),
  slots: {
    actionLabel: ({ action }) => (action ? textSlot(action.label) : []),
    mediaEmpty: () => textIn("span", "f-span", "blockMedia.add"),
  },
});
