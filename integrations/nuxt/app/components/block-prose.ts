// The vue prose block over the app's own prose: the tree renders through
// the `Prose` @prosary/nuxt registers, so the components under the app's
// `components/prose/` stand in for the elements they are named for, in a
// block as on a page.
import Core from "@zoobzio/vue/components/block-prose.vue";

import { Prose } from "#components";
import { wrap } from "@zoobzio/vue/utils/wrap";

export default wrap(Core, {
  pt: { document: { as: Prose } },
});
