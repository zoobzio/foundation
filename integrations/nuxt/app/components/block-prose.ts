// The vue prose block over the app's own prose: the tree renders through
// the `Prose` @prosary/nuxt registers, so the components under the app's
// `components/prose/` stand in for the elements they are named for, in a
// block as on a page. Its table of contents is the layer's own, so its
// entries are NuxtLinks under a label in the visitor's locale. Where it
// is edited, its text is written in the layer's editor, with its icon
// toolbar.
import type { BlockProsePassthrough } from "@zoobzio/vue/types/components/block-prose";

import Core from "@zoobzio/vue/components/block-prose.vue";

import { Prose } from "#components";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import Editor from "./editor";
import Toc from "./toc";

export default wrap(Core, {
  pt: (pt) =>
    layer<BlockProsePassthrough>(pt, {
      document: { as: Prose },
      toc: { as: Toc },
      editor: () => ({ as: Editor }),
    }),
});
