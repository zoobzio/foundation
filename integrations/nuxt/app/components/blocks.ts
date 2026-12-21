// The vue blocks over the layer's own renderers: a prose, a hero, a cards
// and a list block each draw through the layer's wrapper, so a block's
// links are NuxtLinks and its rich text is the app's prose, and a
// calendar, a timeline, a table, an explorer, and a browser block through
// the layer's, so each opens the app's datasets. A renderer the consumer names stands over the
// layer's, as over the package's.
import Core from "@zoobzio/vue/components/blocks.vue";

import { blockRenderers } from "@zoobzio/vue/utils/blocks";
import { wrap } from "@zoobzio/vue/utils/wrap";
import BlockBrowser from "./block-browser";
import BlockCalendar from "./block-calendar";
import BlockCards from "./block-cards";
import BlockExplorer from "./block-explorer";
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
        calendar: { component: BlockCalendar },
        timeline: { component: BlockTimeline },
        table: { component: BlockTable },
        explorer: { component: BlockExplorer },
        browser: { component: BlockBrowser },
      },
      props.renderers,
    ),
  }),
});
