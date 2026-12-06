import type { AnyPage, Node, State } from "@zoobzio/pages";

import { reactive } from "vue";
import { PagesService, createPagesState } from "@zoobzio/pages";
import { fakePages, kinds } from "#test/data/pages";

/** A copy as an API answers with one: through JSON. */
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

/**
 * A real pages service over a reactive container, the test kinds, and a
 * site in memory: every page under the home. A write is stored at the
 * next revision. The shape every consumer builds.
 */
export const makePages = (pages: Record<string, AnyPage> = fakePages()) => {
  const held = (id: string): AnyPage => {
    const page = pages[id];
    if (!page) throw new Error(`No page "${id}"`);
    return page;
  };
  const put = (id: string, patch: Partial<AnyPage>): AnyPage => {
    const page = { ...held(id), ...copy(patch) };
    pages[id] = page;
    return copy(page);
  };
  const node = (page: AnyPage): Node => ({
    id: page.id,
    parentId: page.parentId,
    slug: page.slug,
    position: page.position,
    path: page.path,
    title: page.title,
    description: page.description,
    nav: page.nav,
    status: page.status,
    kind: page.kind,
    revision: page.revision,
    children: Object.values(pages)
      .filter((under) => under.parentId === page.id)
      .map(node),
  });
  const state = reactive(createPagesState()) as State;
  const service = new PagesService("test-pages", { kind: "stack" }, state, {
    kinds,
    tree: async () => node(held("home")),
    fetch: async (id) => copy(held(id)),
    create: async (draft) => {
      throw new Error(`No page is made here: "${draft.slug}"`);
    },
    update: async (id, body) => put(id, body),
    write: async (id, { kind, config, regions }) =>
      put(id, { kind, config, regions, revision: held(id).revision + 1 }),
    publish: async (id) => put(id, { status: "published" }),
    unpublish: async (id) => put(id, { status: "draft" }),
    move: async (id, move) => put(id, { parentId: move.parentId }),
    remove: async (id) => {
      delete pages[id];
    },
  });
  return { service, state };
};
