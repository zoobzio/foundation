import { databaseSchema } from "./schema";

const { queries } = databaseSchema.validators;

/**
 * The row of a page, whole: what `pages.fetch` returns, and every query
 * that writes one and returns it, `pages.write` among them.
 */
export const pageRow = queries["pages.fetch"].row;

/** A row of `pages.tree`: a page without what it is made of. */
export const pageNodeRow = queries["pages.tree"].row;

/** What `pages.move` returns: what stood in the way of the move, if any. */
export const pageMovedRow = queries["pages.move"].row;

/** What `pages.delete` returns: what stood in the way of it, if any. */
export const pageRemovedRow = queries["pages.delete"].row;

/** The row of `pages.published.resolve`: a page as the site draws it. */
export const publishedPageRow = queries["pages.published.resolve"].row;

/** A row of `pages.published.tree`: a page a menu lists. */
export const publishedNodeRow = queries["pages.published.tree"].row;

/** What `pages.create` takes: where a page is made, and all it holds. */
export const pageDraftArguments = queries["pages.create"].arguments;

/** What `pages.update` takes: which page, and what it is known by. */
export const pageArguments = queries["pages.update"].arguments;

/** What `pages.write` takes: which page, what it is made of, over what. */
export const pageContentArguments = queries["pages.write"].arguments;

/** What `pages.move` takes: which page, under which, and where. */
export const pageMoveArguments = queries["pages.move"].arguments;

/** What `pages.published.resolve` takes: the path of a page. */
export const publishedPageArguments =
  queries["pages.published.resolve"].arguments;
