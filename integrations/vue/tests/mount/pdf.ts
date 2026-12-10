import type { Actions, Bytes, Config, State } from "@zoobzio/pdf";

import { reactive } from "vue";
import { PdfService, createPdfState } from "@zoobzio/pdf";
import { passthrough } from "#test/data/pdf";

/**
 * A real pdf service over a reactive container, in the viewer's own
 * forms, on the engine a test file holds. The shape every consumer
 * builds. Motion lands at once, so a page asked for is the page read.
 */
export const makePdf = (
  engine: Actions<Bytes, Bytes>["engine"],
  config: Config = {},
  actions: Partial<Actions<Bytes, Bytes>> = {},
) => {
  const state: State = reactive(createPdfState());
  const service = new PdfService<Bytes, Bytes>("test-pdf", config, state, {
    ...passthrough,
    engine,
    stage: { scrollBehavior: "instant" },
    ...actions,
  });
  return { service, state };
};
