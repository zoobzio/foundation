// The site of the example: a tree of pages over a fake backend, a few
// records in memory, behind the actions an API over the pages would
// answer. A page is made as one of the two kinds the pages ship, each
// framed: a header region and a footer region around its own. Its
// regions hold blocks of the adapters `home.ts` defines.
import type {
  AnyContent,
  AnyPage,
  Node,
  Placed,
  Stale,
  Write,
} from "@zoobzio/pages";

import { splitKind, stackKind } from "@zoobzio/pages";
import { createPages } from "@zoobzio/nuxt/factories/pages";

// The kinds of the app, by the `kind` a page names one with: every page
// and its config is typed by them.
declare module "@zoobzio/pages" {
  interface Kinds {
    stack: typeof stackKind;
    split: typeof splitKind;
  }
}

/** A page as the backend holds one: all but its path, which its place says. */
type Row = Omit<Placed, "path"> & AnyContent;

const row = (
  id: string,
  parentId: string | null,
  position: number,
  title: string,
  content: AnyContent,
  status: Placed["status"] = "published",
): Row => ({
  id,
  parentId,
  slug: parentId === null ? "" : id,
  position,
  title,
  description: null,
  nav: true,
  status,
  revision: 1,
  ...content,
});

/** The pages as stored: what the rows of a database would hold. */
const ROWS: Row[] = [
  row("home", null, 0, "Home", {
    kind: "stack",
    config: {},
    regions: {
      // The header is a region as any other: whatever blocks it holds
      // are drawn across the top, over what the kind lays out.
      header: [
        {
          id: "hero",
          type: "welcome",
          payload: {
            body: "<h1>A site built from <em>pages</em></h1><p>Each page is a stored record: the kind it is made as, the kind's settings, and a list of blocks for each region the kind draws.</p>",
            action: { label: "About this site", to: "/site/about" },
          },
        },
      ],
      main: [{ id: "recent", type: "sermons", payload: { limit: 3 } }],
    },
  }),
  row("about", "home", 0, "About", {
    kind: "split",
    config: { side: "end" },
    regions: {
      header: [
        {
          id: "title",
          type: "welcome",
          payload: {
            body: "<h1>About this site</h1><p>A header over a split: the header is the width of the page, and the two columns stand under it.</p>",
          },
        },
      ],
      main: [
        {
          id: "words",
          type: "article",
          payload: {
            text: "This page is made as a split: its kind draws two regions between its header and its footer.\nThe list beside this one is the second region, and its blocks are fetched as these are.",
          },
        },
      ],
      aside: [{ id: "week", type: "week", payload: {} }],
      footer: [
        {
          id: "more",
          type: "article",
          payload: {
            text: "A footer is a region too: this block is the width of the page again, under both columns.",
          },
        },
      ],
    },
  }),
  row("team", "about", 0, "Team", {
    kind: "stack",
    config: {},
    regions: {
      main: [
        {
          id: "words",
          type: "article",
          payload: {
            text: "A page under another: its path is the slugs from the root down to it.",
          },
        },
      ],
    },
  }),
  row("sermons", "home", 1, "Sermons", {
    kind: "split",
    config: { side: "start" },
    regions: {
      main: [{ id: "all", type: "sermons", payload: { limit: 6 } }],
      aside: [
        {
          id: "latest",
          type: "recording",
          payload: { slug: "faith-and-works" },
          draw: { ratio: "4 / 3" },
        },
      ],
    },
  }),
  // A page with a parameter for its slug: stored once, and drawn at the
  // address of every sermon, whose slug its block reads off the context.
  {
    ...row("sermon", "sermons", 0, "Sermon", {
      kind: "stack",
      config: {},
      regions: { main: [{ id: "watch", type: "watching", payload: {} }] },
    }),
    slug: ":slug",
    nav: false,
  },
  row(
    "events",
    "home",
    2,
    "Events",
    {
      kind: "stack",
      config: {},
      regions: { main: [{ id: "week", type: "week", payload: {} }] },
    },
    "draft",
  ),
];

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A copy as an API answers with one: through JSON. What a write is handed
 * is read out of a reactive container, which `structuredClone` does not
 * take.
 */
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

const held = (id: string): Row => {
  const found = ROWS.find((page) => page.id === id);
  if (!found) throw new Error(`No page "${id}"`);
  return found;
};

const under = (id: string): Row[] =>
  ROWS.filter((page) => page.parentId === id).sort(
    (a, b) => a.position - b.position,
  );

/** A page's address: the slugs from the root down to it. */
const pathOf = (page: Row): string => {
  if (page.parentId === null) return "/";
  const above = pathOf(held(page.parentId));
  return `${above === "/" ? "" : above}/${page.slug}`;
};

/** What a page is known by and where it stands: all but what it is made of. */
const placed = (page: Row): Placed => ({
  id: page.id,
  parentId: page.parentId,
  slug: page.slug,
  position: page.position,
  path: pathOf(page),
  title: page.title,
  description: page.description,
  nav: page.nav,
  status: page.status,
  kind: page.kind,
  revision: page.revision,
});

const whole = (page: Row): AnyPage => copy({ ...page, path: pathOf(page) });

const node = (page: Row): Node => ({
  ...placed(page),
  children: under(page.id).map(node),
});

/** Puts the pages under a page at the positions of their order. */
const settle = (rows: Row[]): void => {
  rows.forEach((page, index) => {
    page.position = index;
  });
};

const backend = {
  tree: async (): Promise<Node> => {
    await pause(150);
    const root = ROWS.find((page) => page.parentId === null);
    if (!root) throw new Error("The site has no home");
    return copy(node(root));
  },
  fetch: async (id: string): Promise<AnyPage> => {
    await pause(150);
    return whole(held(id));
  },
  create: async (draft: {
    parentId: string;
    slug: string;
    title: string;
    description: string | null;
    nav: boolean;
    kind: string;
    config: Record<string, unknown>;
    regions: AnyContent["regions"];
  }): Promise<AnyPage> => {
    await pause(150);
    const page: Row = {
      ...copy(draft),
      id: crypto.randomUUID(),
      position: under(draft.parentId).length,
      status: "draft",
      revision: 1,
    };
    ROWS.push(page);
    return whole(page);
  },
  update: async (
    id: string,
    body: Pick<Row, "slug" | "title" | "description" | "nav">,
  ): Promise<AnyPage> => {
    await pause(150);
    return whole(Object.assign(held(id), copy(body)));
  },
  // Stored over the revision that was read, or not at all: a page
  // written since answers with the revision it has come to.
  write: async (
    id: string,
    { revision, ...content }: Write,
  ): Promise<AnyPage | Stale> => {
    await pause(300);
    const page = held(id);
    if (revision !== null && revision !== page.revision) {
      return { stale: true, revision: page.revision };
    }
    Object.assign(page, copy(content), { revision: page.revision + 1 });
    return whole(page);
  },
  publish: async (id: string): Promise<AnyPage> => {
    await pause(150);
    return whole(Object.assign(held(id), { status: "published" }));
  },
  unpublish: async (id: string): Promise<AnyPage> => {
    await pause(150);
    return whole(Object.assign(held(id), { status: "draft" }));
  },
  move: async (
    id: string,
    { parentId, index }: { parentId: string; index?: number | null },
  ): Promise<AnyPage> => {
    await pause(150);
    const page = held(id);
    const from = page.parentId;
    const beside = under(parentId).filter((other) => other.id !== id);
    beside.splice(index ?? beside.length, 0, page);
    page.parentId = parentId;
    settle(beside);
    if (from !== null && from !== parentId) settle(under(from));
    return whole(page);
  },
  remove: async (id: string): Promise<void> => {
    await pause(150);
    const page = held(id);
    ROWS.splice(ROWS.indexOf(page), 1);
    if (page.parentId !== null) settle(under(page.parentId));
  },
};

export const useSite = createPages("site", {
  kind: "stack",
  kinds: { stack: stackKind, split: splitKind },
  ...backend,
});
