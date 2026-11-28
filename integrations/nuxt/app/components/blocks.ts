// The vue blocks over the layer's own renderers: a prose, a hero, a cards
// and a list block each draw through the layer's wrapper, so a block's
// links are NuxtLinks and its rich text is the app's prose. A renderer
// the consumer names stands over the layer's, as over the package's.
import Core from "@zoobzio/vue/components/blocks.vue";

import { wrap } from "@zoobzio/vue/utils/wrap";
import BlockCards from "./block-cards";
import BlockHero from "./block-hero";
import BlockList from "./block-list";
import BlockProse from "./block-prose";

export default wrap(Core, {
  props: (props) => ({
    ...props,
    renderers: {
      prose: BlockProse,
      hero: BlockHero,
      cards: BlockCards,
      list: BlockList,
      ...props.renderers,
    },
  }),
});
