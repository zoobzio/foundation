// The vue embed block with the lines it is edited by named in the
// visitor's locale: where it is edited, its title and its address are
// each a line a screen reader names.
import type { BlockEmbedPassthrough } from "@zoobzio/vue/types/components/block-embed";

import Core from "@zoobzio/vue/components/block-embed.vue";

import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import { text } from "./text";

export default wrap(Core, {
  // The layer is a function, so it runs in the render, where `text` may
  // be called.
  pt: (pt) =>
    layer<BlockEmbedPassthrough>(pt, {
      title: { "aria-label": text("blockEmbed.title") },
      address: { "aria-label": text("blockEmbed.src") },
    }),
});
