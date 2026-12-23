import type {
  Block,
  Page,
  PageNode,
  PageNodeRow,
  PageRow,
  PublishedNode,
  PublishedNodeRow,
  PublishedPage,
  PublishedPageRow,
  Regions,
} from "@zoobzio/schema/types";

import { toMeta } from "./util";

/**
 * Whether a member of a list is a block: it has the envelope of one, an
 * id, a type and a payload. What its payload holds is its adapter's to
 * read.
 */
const isBlock = (value: unknown): value is Block =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "string" &&
  "type" in value &&
  typeof value.type === "string" &&
  "payload" in value;

/**
 * Reads a `regions` column: the lists of a page's blocks, each under the
 * name of the part it fills. The column is `jsonb` held to an object by a
 * check of its table, and `unknown` to the caller. Each list comes back
 * with its blocks as they were stored, which whoever wrote them held to
 * the schema of a block. A member that is no list is read as an empty
 * one, and a member of a list that is no block is left out.
 */
export const toRegions = (regions: unknown): Regions =>
  Object.fromEntries(
    Object.entries(toMeta(regions)).map(([name, held]) => [
      name,
      Array.isArray(held) ? held.filter(isBlock) : [],
    ]),
  );

/** What every row of a page says of where it stands, named as the API does. */
const toPlaced = (row: PublishedNodeRow) => ({
  id: row.id,
  parentId: row.parent_id,
  slug: row.slug,
  position: row.position,
  path: row.path,
  title: row.title,
  description: row.description,
  nav: row.nav,
});

/**
 * Reads a `status` column, which a check of its table holds to the two a
 * page has, and its row says is text.
 */
const toStatus = (status: string): Page["status"] =>
  status === "published" ? "published" : "draft";

/** What the admin reads of a page beside that, named as the API does. */
const toKept = (row: PageNodeRow) => ({
  status: toStatus(row.status),
  revision: row.revision,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
});

/**
 * Makes the page the API answers with from a row: that of `pages.fetch`,
 * or of any query that writes a page and returns it.
 */
export const toPage = (row: PageRow): Page => ({
  ...toPlaced(row),
  kind: row.kind,
  config: toMeta(row.config),
  regions: toRegions(row.regions),
  ...toKept(row),
});

/**
 * Reads a `params` column: what an address said of the parameters of the
 * page that answered it, each a step of the address. The column is `jsonb`
 * the query builds as an object of text, and `unknown` to the caller. A
 * member that is no text is left out.
 */
export const toParams = (params: unknown): Record<string, string> =>
  Object.fromEntries(
    Object.entries(toMeta(params)).filter(
      (held): held is [string, string] => typeof held[1] === "string",
    ),
  );

/**
 * Makes the page the site draws from the row of `pages.published.resolve`,
 * with the parameters the address it was asked for at holds.
 */
export const toPublishedPage = (row: PublishedPageRow): PublishedPage => ({
  ...toPlaced(row),
  kind: row.kind,
  config: toMeta(row.config),
  regions: toRegions(row.regions),
  updatedAt: row.updated_at.toISOString(),
  params: toParams(row.params),
});

/**
 * Nests the rows of a tree: each made a node, and put among the children
 * of the node its row names as its parent, in the order the rows came,
 * which is each level's own. Returns the node under no other, and null
 * for no rows. A row whose parent is not among them is left out, with
 * all under it.
 */
const nest = <
  Row extends { id: string; parent_id: string | null },
  Node extends { children: Node[] },
>(
  rows: readonly Row[],
  make: (row: Row) => Node,
): Node | null => {
  const nodes = new Map<string, Node>();
  let root: Node | null = null;
  for (const row of rows) {
    const node = make(row);
    nodes.set(row.id, node);
    if (row.parent_id === null) root ??= node;
  }
  for (const row of rows) {
    if (row.parent_id === null) continue;
    const node = nodes.get(row.id);
    if (node) nodes.get(row.parent_id)?.children.push(node);
  }
  return root;
};

/**
 * Makes the tree of the site's pages from the rows of `pages.tree`: the
 * root, with every page under the one it is under, each level in its
 * order. Null for no rows, which a database the preset migrated never
 * returns.
 */
export const toPageTree = (rows: readonly PageNodeRow[]): PageNode | null =>
  nest<PageNodeRow, PageNode>(rows, (row) => ({
    ...toPlaced(row),
    kind: row.kind,
    ...toKept(row),
    children: [],
  }));

/**
 * Makes the tree of the pages on the site from the rows of
 * `pages.published.tree`: the root, with every page under the one it is
 * under, each level in its order. Null for no rows: a site whose home is
 * a draft shows none.
 */
export const toPublishedTree = (
  rows: readonly PublishedNodeRow[],
): PublishedNode | null =>
  nest<PublishedNodeRow, PublishedNode>(rows, (row) => ({
    ...toPlaced(row),
    updatedAt: row.updated_at.toISOString(),
    children: [],
  }));
