// The kinds of the tests, declared as an app declares its own, and a fake
// backend: a site of three pages in memory, behind the actions a pages
// service is wired with. Each action is a spy, so a test reads what the
// service asked of it.
import type { PagesOptions } from "../../app/types/pages";
import type { AnyPage, Node, Placed } from "@zoobzio/pages";

import { defineKind } from "@zoobzio/pages";
import { vi } from "vitest";
import { defineComponent, h, markRaw } from "vue";
import { z } from "zod";

declare module "@zoobzio/pages" {
  interface Kinds {
    stack: typeof stack;
    split: typeof split;
  }
}

export const stack = defineKind({
  label: "form.submit",
  description: "Blocks, one under another",
  schema: z.object({}),
  regions: ["main"],
});

export const split = defineKind({
  schema: z.object({ side: z.enum(["start", "end"]).default("end") }),
  regions: ["main", "aside"],
});

export const kinds = { stack, split };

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
          h("aside", slots.aside?.()),
        ]);
    },
  }),
);

export const layouts = { stack: Stack, split: Split };

/**
 * A copy as an API answers with one: through JSON. What the service
 * hands a write is read out of a reactive container, which
 * `structuredClone` does not take.
 */
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

const placed = (
  id: string,
  parentId: string | null,
  slug: string,
  path: string,
  kind: string,
  held?: Placed,
): Placed => ({
  id,
  parentId,
  slug,
  position: 0,
  path,
  title: held?.title ?? id,
  description: null,
  nav: true,
  status: held?.status ?? "published",
  kind,
  revision: held?.revision ?? 1,
});

/** The pages of the site, whole, by id. */
export const fakePages = (): Record<string, AnyPage> => ({
  home: {
    ...placed("home", null, "", "/", "stack"),
    config: {},
    regions: {
      main: [
        { id: "hero", type: "welcome", payload: { tagline: "Welcome home" } },
        { id: "body", type: "article", payload: { text: "Grace and peace." } },
      ],
    },
  },
  about: {
    ...placed("about", "home", "about", "/about", "split"),
    config: { side: "start" },
    regions: {
      main: [{ id: "body", type: "article", payload: { text: "About us." } }],
      aside: [{ id: "recent", type: "sermons", payload: { limit: 2 } }],
    },
  },
  poster: {
    ...placed("poster", "home", "poster", "/poster", "poster"),
    config: {},
    regions: {},
  },
});

/** The tree of the site: the home, with the pages held under it. */
export const fakeTree = (pages = fakePages()): Node => {
  const node = (page: AnyPage): Placed =>
    placed(page.id, page.parentId, page.slug, page.path, page.kind, page);
  const under = (id: string): Node[] =>
    Object.values(pages)
      .filter((page) => page.parentId === id)
      .map((page) => ({ ...node(page), children: under(page.id) }));
  const root = Object.values(pages).find((page) => page.parentId === null);
  if (!root) throw new Error("No home");
  return { ...node(root), children: under(root.id) };
};

/**
 * The options of a pages factory over the fake site. A write is stored
 * at the next revision, and one over a revision that is not the page's
 * answers that the page is stale.
 */
export const fakeOptions = (
  overrides: Partial<PagesOptions> = {},
): PagesOptions => {
  const pages = fakePages();
  const held = (id: string): AnyPage => {
    const page = pages[id];
    if (!page) throw new Error(`No page "${id}"`);
    return page;
  };
  const put = (id: string, patch: Partial<AnyPage>): AnyPage => {
    const page = { ...held(id), ...patch };
    pages[id] = page;
    return copy(page);
  };
  return {
    kind: "stack",
    kinds,
    tree: vi.fn(async () => copy(fakeTree(pages))),
    fetch: vi.fn(async (id) => copy(held(id))),
    create: vi.fn(async (draft) => {
      const page: AnyPage = {
        ...placed(
          draft.slug,
          draft.parentId,
          draft.slug,
          `/${draft.slug}`,
          draft.kind,
        ),
        title: draft.title,
        status: "draft",
        config: draft.config,
        regions: draft.regions,
      };
      pages[page.id] = page;
      return copy(page);
    }),
    update: vi.fn(async (id, body) => put(id, body)),
    write: vi.fn(async (id, { revision, ...content }) => {
      const page = held(id);
      if (revision !== null && revision !== page.revision) {
        return { stale: true as const, revision: page.revision };
      }
      return put(id, { ...content, revision: page.revision + 1 });
    }),
    publish: vi.fn(async (id) => put(id, { status: "published" })),
    unpublish: vi.fn(async (id) => put(id, { status: "draft" })),
    move: vi.fn(async (id, move) => put(id, { parentId: move.parentId })),
    remove: vi.fn(async (id) => {
      delete pages[id];
    }),
    ...overrides,
  };
};
