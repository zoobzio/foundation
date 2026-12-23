import type {
  AnyContent,
  AnyPage,
  AnyRegions,
  Content,
  Kind,
  Match,
  Node,
  Offer,
  Page,
  Placed,
  Reading,
  Stale,
} from "./types";
import type { ZodType } from "zod";

const plain = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Whether two values hold the same data. Objects compare by their defined
 * members in any order, so a key that is `undefined` is the same as one
 * that is absent; arrays compare member for member, in order; anything
 * else compares by identity. Meant for what a page holds: data that
 * survives JSON.
 */
export const same = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => same(item, b[i]));
  }
  if (!plain(a) || !plain(b)) return false;
  const defined = (o: Record<string, unknown>) =>
    Object.keys(o).filter((key) => o[key] !== undefined);
  const keys = defined(a);
  return (
    keys.length === defined(b).length &&
    keys.every((key) => same(a[key], b[key]))
  );
};

/**
 * Creates a kind. Returns it as given: the schema and the names of its
 * regions are inferred, so a page of the kind is typed by them.
 */
export const defineKind = <S extends ZodType, const R extends string>(
  kind: Kind<S, R>,
): Kind<S, R> => kind;

/**
 * A page the service built, as one of the registry's. The service reads
 * a page with nothing assumed of its kind, and what it builds from one
 * that was held is of the kind that one was.
 */
export function typed(page: AnyPage): Page;
export function typed(page: AnyPage | null): Page | null;
export function typed(page: unknown): unknown {
  return page;
}

/** What a page is made of, as one of the registry's. See {@link typed}. */
export function typedContent(content: AnyContent | null): Content | null;
export function typedContent(content: unknown): unknown {
  return content;
}

/** What a page is made of, with nothing assumed of its kind. */
export function loose(content: Partial<Content>): Partial<AnyContent>;
export function loose(content: unknown): unknown {
  return content;
}

/** What a page is made of, apart from where it stands. */
export const contentOf = (page: AnyContent): AnyContent => ({
  kind: page.kind,
  config: page.config,
  regions: page.regions,
});

/** What a page is known by and where it stands, apart from the rest. */
export const placedOf = (page: Placed): Placed => ({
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
});

/** Whether a `write` answered that the page had been written since. */
export const isStale = (answer: AnyPage | Stale): answer is Stale =>
  "stale" in answer && answer.stale === true;

/**
 * Every node of a tree, in its order: a node, then those under it, each
 * level in the order it holds them.
 */
export const flatten = (tree: Node | null): Node[] =>
  tree === null ? [] : [tree, ...tree.children.flatMap(flatten)];

/** A path as a page has one: no slash at its end, unless it is the root's. */
export const normalize = (path: string): string =>
  path.replace(/\/+$/, "") || "/";

/** The segments of a path: what stands between its slashes. */
const segments = (path: string): string[] => path.split("/").filter(Boolean);

/**
 * The parameter a slug names, where it names one: `id` for `:id`. A
 * page of such a slug stands for every address that has one segment
 * there, and the segment is the parameter's value.
 */
export const paramOf = (slug: string): string | undefined =>
  slug.length > 1 && slug.startsWith(":") ? slug.slice(1) : undefined;

/**
 * The parameters a path holds, in its order: `["id"]` for
 * `/people/:id`. None for the path of a page that stands at one address.
 */
export const paramsOf = (path: string): string[] =>
  segments(path).flatMap((segment) => paramOf(segment) ?? []);

/**
 * The address of a page whose path holds parameters, each replaced with
 * its value, encoded as a segment of an address is. Nothing where a
 * parameter has no value. A path that holds none comes back as it is.
 */
export const fillPath = (
  path: string,
  params: Record<string, string | undefined> = {},
): string | undefined => {
  const filled: string[] = [];
  for (const segment of segments(path)) {
    const name = paramOf(segment);
    if (name === undefined) {
      filled.push(segment);
      continue;
    }
    const value = Object.hasOwn(params, name) ? params[name] : undefined;
    if (value === undefined || value === "") return undefined;
    filled.push(encodeURIComponent(value));
  }
  return `/${filled.join("/")}`;
};

/**
 * The page of a tree an address answers to, with the parameters read off
 * the address. The address is walked down from the root, a segment to a
 * level: a page of that very slug is taken first, and then one whose slug
 * is a parameter, which any segment answers. Where the pages under the
 * first do not answer the rest of the address, the next is tried. The
 * segments are read as they are given, so an address is handed over
 * decoded, as a router holds one.
 *
 * It needs no service: a site that draws a tree it was handed finds its
 * page with this.
 */
export const matchPage = (
  tree: Node | null,
  path: string,
): Match | undefined => {
  if (tree === null) return undefined;
  const walk = (
    node: Node,
    rest: string[],
    params: Record<string, string>,
  ): Match | undefined => {
    const [segment, ...below] = rest;
    if (segment === undefined) return { node, params };
    for (const child of node.children) {
      if (paramOf(child.slug) !== undefined || child.slug !== segment) continue;
      const found = walk(child, below, params);
      if (found) return found;
    }
    for (const child of node.children) {
      const name = paramOf(child.slug);
      if (name === undefined) continue;
      const found = walk(child, below, { ...params, [name]: segment });
      if (found) return found;
    }
    return undefined;
  };
  return walk(tree, segments(path), {});
};

/**
 * A tree with one node's own members replaced, and its children as they
 * were. The tree is built again down to the node, so a reactive proxy
 * tracks the change; a tree that does not hold the node comes back as it
 * is.
 */
export const replace = (tree: Node, placed: Placed): Node => {
  if (tree.id === placed.id) return { ...placed, children: tree.children };
  let changed = false;
  const children = tree.children.map((child) => {
    const next = replace(child, placed);
    if (next !== child) changed = true;
    return next;
  });
  return changed ? { ...tree, children } : tree;
};

/**
 * Reads what a page is made of through its kind: what a view draws a
 * page from, and what tells a page the app cannot read. The kind is
 * found under the page's `kind`, the config goes through the kind's
 * schema, and the regions come back as the kind draws them: a list under
 * each name it has, empty where the page holds none, in the kind's
 * order. `held` is the lists under names the kind does not draw, kept as
 * they are.
 *
 * It needs no service: a site that draws a page it was handed reads it
 * with this.
 */
export const readPage = (
  kinds: Record<string, Kind> | readonly Offer[],
  content: AnyContent,
): Reading => {
  const kind = offerOf(kinds, content.kind);
  if (!kind) {
    return {
      ok: false,
      stage: "kind",
      cause: new Error(`pages: no kind "${content.kind}"`),
    };
  }
  const parsed = kind.schema.safeParse(content.config);
  if (!parsed.success) {
    return { ok: false, stage: "config", cause: parsed.error };
  }
  const regions: AnyRegions = {};
  for (const name of kind.regions) regions[name] = content.regions[name] ?? [];
  const held: AnyRegions = {};
  for (const [name, blocks] of Object.entries(content.regions)) {
    if (!kind.regions.includes(name)) held[name] = blocks;
  }
  return { ok: true, kind, config: parsed.data, regions, held };
};

const offerOf = (
  kinds: Record<string, Kind> | readonly Offer[],
  key: string,
): Offer | undefined => {
  if (isRoster(kinds)) return kinds.find((offer) => offer.key === key);
  const kind = Object.hasOwn(kinds, key) ? kinds[key] : undefined;
  return kind && { ...kind, key };
};

const isRoster = (
  kinds: Record<string, Kind> | readonly Offer[],
): kinds is readonly Offer[] => Array.isArray(kinds);

/** What a failure says: an error's message, or the thing as a string. */
export const messageOf = (cause: unknown): string =>
  cause instanceof Error ? cause.message : String(cause);
