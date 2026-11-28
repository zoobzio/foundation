// The vue hero block over the layer's hero: NuxtLink under its action,
// and its action's label in the visitor's locale.
import Core from "@zoobzio/vue/components/block-hero.vue";

import { wrap } from "@zoobzio/vue/utils/wrap";
import Hero from "./hero";

export default wrap(Core, {
  pt: { hero: { as: Hero } },
});
