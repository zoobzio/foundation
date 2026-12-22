// The vue hero block with the app's own prose under its body, as a prose
// block's is, and NuxtLink under each call to action, whose label reads
// in the visitor's locale. Where it is edited, its body is written in
// the layer's editor, with its icon toolbar, and its picture is named
// with the layer's media input, each label in the visitor's locale.
import type { BlockHeroPassthrough } from "@zoobzio/vue/types/components/block-hero";

import Core from "@zoobzio/vue/components/block-hero.vue";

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
    layer<BlockHeroPassthrough>(pt, {
      body: { as: Prose },
      link: () => ({ as: NuxtLink }),
      editor: () => ({ as: Editor }),
      mediaTrigger: (media) => ({
        "aria-label": text(media ? "blockMedia.change" : "blockMedia.add"),
      }),
      mediaInput: { as: BlockMediaInput },
    }),
  slots: {
    actionLabel: ({ action }) => textSlot(action.label),
    mediaEmpty: () => textIn("span", "f-span", "blockMedia.add"),
  },
});
