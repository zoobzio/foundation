// The vue hero block with the app's own prose under its body, as a prose
// block's is, and NuxtLink under each call to action, whose label reads
// in the visitor's locale.
import type { BlockHeroPassthrough } from "@zoobzio/vue/types/components/block-hero";

import Core from "@zoobzio/vue/components/block-hero.vue";

import NuxtLink from "#app/components/nuxt-link";
import { Prose } from "#components";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import { textSlot } from "./text";

export default wrap(Core, {
  pt: (pt) =>
    layer<BlockHeroPassthrough>(pt, {
      body: { as: Prose },
      link: () => ({ as: NuxtLink }),
    }),
  slots: {
    actionLabel: ({ action }) => textSlot(action.label),
  },
});
