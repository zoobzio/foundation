import type { PdfGroup, PdfTool } from "../types/components/pdf";
import type { ComputedRef, MaybeRefOrGetter, Ref } from "vue";
import type { Service } from "@zoobzio/pdf";

import { computed, onMounted, onScopeDispose, ref, toValue } from "vue";
import { PDF_FILE_NAME } from "../constants/pdf";
import { pdfGroups, pdfMarkers, pdfTools } from "../utils/pdf";

/**
 * The viewer's view model: the toolbar's tools and their groups, whether
 * the outline's panel is open with `outline` to open and shut it, whether
 * the annotations' panel is open with `annotate` to open and shut it and
 * the `markers` it offers, and `drawn`, which says the pages may be drawn. `pdf.vue` is one rendering
 * of it; a consumer's own component is another.
 *
 * The pages are drawn by EmbedPDF's own components, in a browser, over a
 * document that shows: `drawn` is true once the scope is mounted and the
 * service is `ready`, so nothing of them renders on a server or before
 * there is a document. Opening the outline's panel reads the outline, the
 * first time for each document; a new document finds the panel as it was
 * left, and reads its own outline if it is open.
 *
 * @param service - The pdf service.
 * @param name - The file name a download is saved under.
 */
export const usePdf = <I, O>(
  service: Service<I, O>,
  name?: MaybeRefOrGetter<string | undefined>,
): {
  tools: ComputedRef<PdfTool[]>;
  groups: ComputedRef<PdfGroup[]>;
  outlined: Ref<boolean>;
  outline: (open?: boolean) => void;
  annotated: Ref<boolean>;
  annotate: (open?: boolean) => void;
  markers: ComputedRef<PdfTool[]>;
  drawn: ComputedRef<boolean>;
} => {
  const mounted = ref(false);
  onMounted(() => {
    mounted.value = true;
  });
  const drawn = computed(() => mounted.value && service.status === "ready");

  const outlined = ref(false);
  const outline = (open: boolean = !outlined.value): void => {
    outlined.value = open;
    if (open) void service.contents();
  };
  const off = service.on("loaded", () => {
    if (outlined.value) void service.contents();
  });
  onScopeDispose(off);

  const annotated = ref(false);
  const annotate = (open: boolean = !annotated.value): void => {
    annotated.value = open;
  };
  const markers = computed(() => pdfMarkers(service));

  const tools = computed(() =>
    pdfTools(service, {
      outlined: outlined.value,
      outline: () => outline(),
      annotated: annotated.value,
      annotate: () => annotate(),
      name: toValue(name) ?? PDF_FILE_NAME,
    }),
  );
  const groups = computed(() => pdfGroups(tools.value));

  return {
    tools,
    groups,
    outlined,
    outline,
    annotated,
    annotate,
    markers,
    drawn,
  };
};
