// The kinds of the tests, declared as an app declares its own: `stack`
// draws one region, and `split` two, with a config that says which side
// the second stands on. Each layout places its regions through the slot
// of the region's name, and writes what it was handed where a test reads
// it. Beside them are the two kinds the pages ship, each under a key of
// the tests' own, as an app registers them, and drawn by the layout the
// package has for it.
import type { PageLayouts } from "../../src/types/components/page";
import type { AnyPage, Content, Registry } from "@zoobzio/pages";

import { defineKind, splitKind, stackKind } from "@zoobzio/pages";
import { defineComponent, h, markRaw } from "vue";
import { z } from "zod";
import PageSplit from "../../src/components/page-split.vue";
import PageStack from "../../src/components/page-stack.vue";

declare module "@zoobzio/pages" {
  interface Kinds {
    stack: typeof stack;
    split: typeof split;
    framed: typeof stackKind;
    sided: typeof splitKind;
  }
}

export const stack = defineKind({
  label: "Stack",
  schema: z.object({}),
  regions: ["main"],
});

export const split = defineKind({
  label: "Split",
  schema: z.object({ side: z.enum(["start", "end"]).default("end") }),
  regions: ["main", "aside"],
});

export const kinds: Registry = {
  stack,
  split,
  framed: stackKind,
  sided: splitKind,
};

export const Stack = markRaw(
  defineComponent({
    name: "Stack",
    props: { config: Object, regions: Object },
    setup(_, { slots }) {
      return () => h("main", { class: "stack" }, slots.main?.());
    },
  }),
);

export const Split = markRaw(
  defineComponent({
    name: "Split",
    props: { config: Object, regions: Object },
    setup(props, { slots }) {
      return () =>
        h("div", { class: "split", "data-side": props.config?.side }, [
          h("main", slots.main?.()),
          h(
            "aside",
            { "data-count": props.regions?.aside?.length },
            slots.aside?.(),
          ),
        ]);
    },
  }),
);

export const layouts: PageLayouts = {
  stack: Stack,
  split: Split,
  framed: markRaw(PageStack),
  sided: markRaw(PageSplit),
};

/** A page of one region: a hero over an article. */
export const fakeStack = (): Content => ({
  kind: "stack",
  config: {},
  regions: {
    main: [
      { id: "hero", type: "welcome", payload: { tagline: "Welcome home" } },
      { id: "body", type: "article", payload: { text: "Grace and peace." } },
    ],
  },
});

/** A page of two regions, and a list its kind does not draw. */
export const fakeSplit = (): Content => ({
  kind: "split",
  config: { side: "start" },
  regions: {
    main: [{ id: "body", type: "article", payload: { text: "About us." } }],
    aside: [{ id: "recent", type: "sermons", payload: { limit: 2 } }],
    footer: [{ id: "week", type: "week", payload: {} }],
  },
});

/** A page of the shipped stack: a header over its one region. */
export const fakeFramed = (): Content => ({
  kind: "framed",
  config: {},
  regions: {
    header: [
      { id: "hero", type: "welcome", payload: { tagline: "Welcome home" } },
    ],
    main: [
      { id: "body", type: "article", payload: { text: "Grace and peace." } },
    ],
  },
});

/** A page of the shipped split: every region it draws holds a block. */
export const fakeSided = (): Content => ({
  kind: "sided",
  config: { side: "start" },
  regions: {
    header: [{ id: "hero", type: "welcome", payload: { tagline: "About us" } }],
    main: [{ id: "body", type: "article", payload: { text: "Who we are." } }],
    aside: [{ id: "note", type: "article", payload: { text: "Sundays." } }],
    footer: [{ id: "end", type: "article", payload: { text: "Come by." } }],
  },
});

/** A page read whole, as an API answers with one. */
const whole = (
  id: string,
  content: { kind: string; config: object; regions: object },
): AnyPage => ({
  id,
  parentId: id === "home" ? null : "home",
  slug: id === "home" ? "" : id,
  position: 0,
  path: id === "home" ? "/" : `/${id}`,
  title: id,
  description: null,
  nav: true,
  status: "published",
  revision: 1,
  kind: content.kind,
  config: { ...content.config },
  regions: { ...content.regions },
});

/**
 * The pages of a site, by id: one of each kind, one of a kind there is
 * none of, and one whose config its kind cannot read.
 */
export const fakePages = (): Record<string, AnyPage> => ({
  home: whole("home", fakeStack()),
  about: whole("about", fakeSplit()),
  framed: whole("framed", fakeFramed()),
  sided: whole("sided", fakeSided()),
  poster: whole("poster", { kind: "poster", config: {}, regions: {} }),
  broken: whole("broken", {
    kind: "split",
    config: { side: "top" },
    regions: {},
  }),
});
