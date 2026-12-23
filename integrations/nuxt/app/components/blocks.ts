// The vue blocks over the layer's own renderers: a prose, a hero, a cards
// and a list block each draw through the layer's wrapper, so a block's
// links are NuxtLinks and its rich text is the app's prose, an embed
// block through the layer's, so what it is edited by is named in the
// visitor's locale, and a
// calendar, a timeline, a table, a gallery, an explorer, and a browser block through
// the layer's, so each opens the app's datasets. A renderer the consumer names stands over the
// layer's, as over the package's.
import type { BlocksPassthrough } from "@zoobzio/vue/types/components/blocks";

import Core from "@zoobzio/vue/components/blocks.vue";

import { blockRenderers } from "@zoobzio/vue/utils/blocks";
import { layer } from "@zoobzio/vue/utils/passthrough";
import { wrap } from "@zoobzio/vue/utils/wrap";
import { blockServiceOf } from "../utils/block-services";
import BlockBrowser from "./block-browser";
import BlockCalendar from "./block-calendar";
import BlockCards from "./block-cards";
import BlockEmbed from "./block-embed";
import BlockExplorer from "./block-explorer";
import BlockGallery from "./block-gallery";
import BlockHero from "./block-hero";
import BlockList from "./block-list";
import BlockProse from "./block-prose";
import BlockTable from "./block-table";
import BlockTimeline from "./block-timeline";

export default wrap(Core, {
  props: (props) => ({
    ...props,
    renderers: blockRenderers(
      {
        prose: { component: BlockProse },
        hero: { component: BlockHero },
        cards: { component: BlockCards },
        list: { component: BlockList },
        embed: { component: BlockEmbed },
        calendar: { component: BlockCalendar },
        timeline: { component: BlockTimeline },
        table: { component: BlockTable },
        gallery: { component: BlockGallery },
        explorer: { component: BlockExplorer },
        browser: { component: BlockBrowser },
      },
      props.renderers,
    ),
    // A block that draws from a service of its own is handed the one
    // the blocks service made for it as it was fetched.
    pt: layer<BlocksPassthrough>(props.pt, {
      renderer: (block) => {
        const service = blockServiceOf(props.service, block);
        return service ? { service } : {};
      },
    }),
  }),
});
