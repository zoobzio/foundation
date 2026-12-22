// The vue media input with its labels in the visitor's locale: what a
// block that is edited where it is drawn names its picture with.
import Core from "@zoobzio/vue/components/block-media-input.vue";

import { wrap } from "@zoobzio/vue/utils/wrap";
import { textIn, textSlot } from "./text";

export default wrap(Core, {
  slots: {
    srcLabel: () => textIn("span", "f-span", "blockMedia.src"),
    altLabel: () => textIn("span", "f-span", "blockMedia.alt"),
    submitLabel: () => textSlot("blockMedia.apply"),
    removeLabel: () => textSlot("blockMedia.remove"),
  },
});
