// A registry and a backend for the tests: two kinds, declared as an app
// declares its own, and a site held in memory that answers as an API
// over the pages does, each answer a copy of its own.
import { z } from "zod";
import { defineKind } from "../src/util";
import type {
  AnyContent,
  AnyPage,
  Body,
  Draft,
  Move,
  Node,
  Registry,
  Stale,
  Write,
} from "../src/types";

declare module "../src/types" {
  interface Kinds {
    stack: typeof stack;
    sidebar: typeof sidebar;
  }
}

export const stack = defineKind({
  label: "Stack",
  description: "Blocks one under another",
  schema: z.object({}),
  regions: ["main"],
});

export const sidebar = defineKind({
  schema: z.object({
    side: z.enum(["start", "end"]),
    width: z.number().default(320),
  }),
  regions: ["main", "aside"],
});

export const kinds: Registry = { stack, sidebar };

/** A page as the backend keeps one: flat, with the id of its parent. */
type Row = AnyPage;

const row = (
  id: string,
  parentId: string | null,
  slug: string,
  position: number,
  content: Partial<AnyContent> = {},
): Row => ({
  id,
  parentId,
  slug,
  position,
  path: "",
  title: slug || "Home",
  description: null,
  nav: true,
  status: "published",
  kind: "stack",
  revision: 1,
  config: {},
  regions: { main: [] },
  ...content,
});

/**
 * A site in memory. `rows` is what it holds, and each method answers as
 * the API does: a page whole, the tree nested, a stale write as a
 * `Stale`.
 */
export const makeSite = () => {
  const rows: Row[] = [
    row("root", null, "", 0),
    row("about", "root", "about", 0, {
      regions: {
        main: [{ id: "a1", type: "text", payload: { text: "Who we are" } }],
      },
    }),
    row("staff", "about", "staff", 0),
    row("visit", "root", "visit", 1, {
      kind: "sidebar",
      config: { side: "end" },
      regions: {
        main: [{ id: "v1", type: "text", payload: { text: "Come by" } }],
        aside: [{ id: "v2", type: "text", payload: { text: "Sundays" } }],
      },
    }),
  ];
  let made = 0;

  const get = (id: string): Row => {
    const found = rows.find((held) => held.id === id);
    if (!found) throw new Error(`no page ${id}`);
    return found;
  };
  const under = (id: string | null) =>
    rows
      .filter((held) => held.parentId === id)
      .sort((a, b) => a.position - b.position);
  const pathOf = (held: Row): string => {
    if (held.parentId === null) return "/";
    const above = pathOf(get(held.parentId));
    return `${above === "/" ? "" : above}/${held.slug}`;
  };
  const whole = (held: Row): AnyPage =>
    structuredClone({ ...held, path: pathOf(held) });
  const nest = (held: Row): Node => {
    const { config: _, regions: __, ...placed } = whole(held);
    return { ...placed, children: under(held.id).map(nest) };
  };
  const renumber = (id: string | null) =>
    under(id).forEach((held, index) => {
      held.position = index;
    });

  return {
    rows,
    get,
    tree: async (): Promise<Node> => nest(get("root")),
    fetch: async (id: string): Promise<AnyPage> => whole(get(id)),
    create: async (draft: Required<Draft>): Promise<AnyPage> => {
      const { parentId, ...rest } = draft;
      const held: Row = {
        ...row(
          `new-${(made += 1)}`,
          parentId,
          rest.slug,
          under(parentId).length,
        ),
        title: rest.title,
        description: rest.description,
        nav: rest.nav,
        kind: rest.kind,
        config: rest.config,
        regions: rest.regions,
        status: "draft",
      };
      rows.push(held);
      return whole(held);
    },
    update: async (id: string, body: Body): Promise<AnyPage> => {
      Object.assign(get(id), body);
      return whole(get(id));
    },
    write: async (id: string, write: Write): Promise<AnyPage | Stale> => {
      const held = get(id);
      const { revision, ...content } = write;
      if (revision !== null && revision !== held.revision) {
        return { stale: true, revision: held.revision };
      }
      Object.assign(held, structuredClone(content), {
        revision: held.revision + 1,
      });
      return whole(held);
    },
    publish: async (id: string): Promise<AnyPage> => {
      get(id).status = "published";
      return whole(get(id));
    },
    unpublish: async (id: string): Promise<AnyPage> => {
      get(id).status = "draft";
      return whole(get(id));
    },
    move: async (id: string, move: Move): Promise<AnyPage> => {
      const held = get(id);
      const from = held.parentId;
      const beside = under(move.parentId).filter((other) => other.id !== id);
      const index = Math.min(move.index ?? beside.length, beside.length);
      beside.splice(index, 0, held);
      held.parentId = move.parentId;
      beside.forEach((other, place) => {
        other.position = place;
      });
      renumber(from);
      return whole(held);
    },
    remove: async (id: string): Promise<void> => {
      const held = get(id);
      rows.splice(rows.indexOf(held), 1);
      renumber(held.parentId);
    },
  };
};

export type Site = ReturnType<typeof makeSite>;
