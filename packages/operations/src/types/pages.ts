import type {
  Page,
  PageBody,
  PageContent,
  PageDraft,
  PageMove,
  PageNode,
  PublishedNode,
  PublishedPage,
} from "@zoobzio/schema/types";
import type { Database } from "./database";

/**
 * The queries a site reads its pages by: those under `pages.published`,
 * of the database of the API, or of one that connects as another role.
 */
export type PublishedQueries = Database["pages"]["published"];

/**
 * The pages of a site, as whoever keeps them reads and writes them: every
 * page, the drafts among them. A page comes back as the API answers with
 * it, and what is not there or is refused is an exception of the preset,
 * so an endpoint returns what a method does and catches nothing.
 *
 * A page is held to the envelope of its blocks and no further: which
 * kinds there are, what the config of one holds, and what a block of a
 * type holds are the site's, and an API that holds a page to them does so
 * in an endpoint of its own, before it writes.
 */
export interface PagesProvider {
  /** The root, with every page under the page it is under, in order. */
  tree(): Promise<PageNode>;

  /**
   * Makes a draft under a page, after the pages there already.
   *
   * @throws PageNotFound when there is no page to make it under.
   * @throws PathTaken when a page there has the slug already.
   */
  create(draft: PageDraft): Promise<Page>;

  /** @throws PageNotFound when no page has the id. */
  fetch(id: string): Promise<Page>;

  /**
   * Writes what a page is known by: its slug, its title, its description
   * and whether a menu lists it. Every page under it takes the new slug
   * into its path.
   *
   * @throws PageNotFound when no page has the id.
   * @throws PathTaken when a page beside it has the slug already.
   * @throws PageRoot when the root is given a slug.
   * @throws BadRequestException when a page that is not the root is given
   * an empty one.
   */
  update(id: string, body: PageBody): Promise<Page>;

  /**
   * Writes what a page is made of, whole, over the revision that was
   * read, or over whatever is held when none is named.
   *
   * @throws PageNotFound when no page has the id.
   * @throws PageStale when the page has been written since that revision.
   */
  write(id: string, content: PageContent): Promise<Page>;

  /**
   * Publishes a page: it is on the site once every page above it is.
   *
   * @throws PageNotFound when no page has the id.
   */
  publish(id: string): Promise<Page>;

  /**
   * Takes a page off the site, and every page under it with it.
   *
   * @throws PageNotFound when no page has the id.
   */
  unpublish(id: string): Promise<Page>;

  /**
   * Moves a page under another, or within the one it is under, with
   * every page under it. Returns the page where it now stands.
   *
   * @throws PageNotFound when no page has the id, or there is no page to
   * move it under: the problem carries the id of the one that is not there.
   * @throws PageRoot when the page is the root.
   * @throws PageWithin when it is moved under itself, or a page under it.
   * @throws PathTaken when a page there has its slug already.
   */
  move(id: string, move: PageMove): Promise<Page>;

  /**
   * Removes a page that holds no other.
   *
   * @throws PageNotFound when no page has the id.
   * @throws PageRoot when the page is the root.
   * @throws PageHeld when a page is under it.
   */
  remove(id: string): Promise<void>;
}

/**
 * The pages that are on the site, as a visitor reads them: a page is on
 * the site when it and every page above it are published. Nothing here
 * asks who calls, returns a draft, or writes.
 */
export interface PublishedPagesProvider {
  /**
   * The root, with every page that is on the site under the page it is
   * under, in order: what a menu and a build of the site name their pages
   * from.
   *
   * @throws NotFoundException when the site shows no page: its home is a
   * draft.
   */
  tree(): Promise<PublishedNode>;

  /**
   * The page an address answers to, with what it is made of. A slash at
   * the end of the path is not part of it. A page whose path holds a
   * parameter, `/people/:id`, answers to any one step there, and comes
   * back with what the address says of it as its `params`; a page at that
   * very path is taken first.
   *
   * @throws NotFoundException when no page is there, or the one there is
   * not on the site.
   */
  resolve(path: string): Promise<PublishedPage>;
}
