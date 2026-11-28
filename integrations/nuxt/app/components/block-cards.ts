// The vue cards block with NuxtLink under each card's title and under the
// block's call to action, whose label reads in the visitor's locale, and
// the app's own prose under a body that is rich text.
import type { BlockCardsPassthrough } from "@zoobzio/vue/types/components/block-cards";

import Core from "@zoobzio/vue/components/block-cards.vue";

import NuxtLink from "#app/components/nuxt-link";
import { Prose } from "#components";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import { textSlot } from "./text";

export default wrap(Core, {
  pt: (pt) =>
    layer<BlockCardsPassthrough>(pt, {
      link: () => ({ as: NuxtLink }),
      body: () => ({ as: Prose }),
      action: { as: NuxtLink },
    }),
  slots: {
    actionLabel: ({ action }) => (action ? textSlot(action.label) : []),
  },
});
