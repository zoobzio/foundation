// The vue text search with the `search` icon before its input and its
// placeholder in the visitor's locale.
import Core from "@zoobzio/vue/components/text-search.vue";

import { icon } from "./icon";
import { textIf } from "./text";
import { wrap } from "@zoobzio/vue/utils/wrap";

export default wrap(Core, {
  props: (props) => ({ ...props, placeholder: textIf(props.placeholder) }),
  slots: {
    inputPrepend: () => [icon("search")],
  },
});
