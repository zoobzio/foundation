import type {
  PageAddress,
  PageArguments,
  PageBody,
  PageContent,
  PageContentArguments,
  PageDraft,
  PageDraftArguments,
  PageMove,
  PageMoveArguments,
  PagePath,
  PublishedPageArguments,
} from "@zoobzio/schema/types";

/** Makes what `pages.create` takes from a new page. */
export const toPageDraftArguments = (draft: PageDraft): PageDraftArguments => ({
  parent: draft.parentId,
  slug: draft.slug,
  title: draft.title,
  description: draft.description,
  nav: draft.nav,
  kind: draft.kind,
  config: draft.config,
  regions: draft.regions,
});

/**
 * Makes what `pages.update` takes from the path of a page and what it is
 * to be known by. A null description clears its column.
 */
export const toPageArguments = (
  path: PagePath,
  body: PageBody,
): PageArguments => ({
  id: path.id,
  slug: body.slug,
  title: body.title,
  description: body.description,
  nav: body.nav,
});

/**
 * Makes what `pages.write` takes from the path of a page and what it is
 * to be made of, with the revision that is written over.
 */
export const toPageContentArguments = (
  path: PagePath,
  content: PageContent,
): PageContentArguments => ({
  id: path.id,
  kind: content.kind,
  config: content.config,
  regions: content.regions,
  revision: content.revision,
});

/** Makes what `pages.move` takes from the path of a page and its move. */
export const toPageMoveArguments = (
  path: PagePath,
  move: PageMove,
): PageMoveArguments => ({
  id: path.id,
  parent: move.parentId,
  index: move.index,
});

/**
 * Makes what `pages.published.resolve` takes from the address a visitor
 * asked for: the path as the database keeps one, with no slash at its
 * end, unless it is the root's.
 */
export const toPublishedPageArguments = (
  address: PageAddress,
): PublishedPageArguments => ({
  path: address.path.replace(/\/+$/, "") || "/",
});
