// The endpoints over the pages of a site: the tree of them, and each one
// read, written, published, moved and removed, by whoever keeps the site.
import {
  page,
  pageBody,
  pageContent,
  pageDraft,
  pageMove,
  pageNode,
  pagePath,
} from "@zoobzio/schema/wire";
import { BadRequestException, apiary } from "open-apiary";
import { z } from "zod";

import { PagesContract } from "../contracts/pages";
import {
  PageHeld,
  PageNotFound,
  PageRoot,
  PageStale,
  PageWithin,
  PathTaken,
} from "../exceptions/pages";

/**
 * Returns the tree of the site's pages: the root, with every page under
 * the page it is under, each level in its order, the drafts among them.
 * A node says what its page is known by, and not what it is made of: a
 * page is read whole by its id.
 */
export const getPages = apiary
  .GET("/pages", {}, pageNode)
  .handle((ctx) => ctx.resolve(PagesContract).tree())
  .withScopes("pages:read")
  .withTags("pages")
  .withSpec({ summary: "Get the tree of pages" });

/**
 * Makes a page under another, after the pages there already: a draft, at
 * its first revision. A page to make it under that is not there is a 404,
 * and a slug a page there has already a 409.
 *
 * The preset takes any kind, any config and any block that has the
 * envelope of one: an API that names its kinds, or has a schema for a
 * config or a payload, replaces this endpoint with one of its own that
 * checks first.
 */
export const postPages = apiary
  .POST("/pages", { body: pageDraft }, page)
  .handle((ctx, input) => ctx.resolve(PagesContract).create(input.body))
  .withExceptions(PageNotFound, PathTaken)
  .withScopes("pages:write")
  .withTags("pages")
  .withSpec({ summary: "Create a page" });

/** Returns one page, with what it is made of. A missing page is a 404. */
export const getPagesById = apiary
  .GET("/pages/{id}", { path: pagePath }, page)
  .handle((ctx, input) => ctx.resolve(PagesContract).fetch(input.path.id))
  .withExceptions(PageNotFound)
  .withScopes("pages:read")
  .withTags("pages")
  .withSpec({ summary: "Get a page" });

/**
 * Writes what a page is known by: its slug, its title, its description,
 * null to clear it, and whether a menu lists it. Every page under it
 * takes a new slug into its path. A slug a page beside it has is a 409,
 * and so is one given to the root, whose slug is empty; an empty one
 * given to any other page is a 400. What the page is made of is left as
 * it is, at the revision it has.
 */
export const putPagesById = apiary
  .PUT("/pages/{id}", { path: pagePath, body: pageBody }, page)
  .handle((ctx, input) =>
    ctx.resolve(PagesContract).update(input.path.id, input.body),
  )
  .withExceptions(PageNotFound, PathTaken, PageRoot, BadRequestException)
  .withScopes("pages:write")
  .withTags("pages")
  .withSpec({ summary: "Update a page" });

/**
 * Removes a page that holds no other. The root is not removed, and
 * neither is a page with pages under it, each a 409: those are moved or
 * removed first. The status is 204, with no body.
 */
export const deletePagesById = apiary
  .DELETE("/pages/{id}", { path: pagePath }, z.undefined())
  .handle(async (ctx, input) => {
    await ctx.resolve(PagesContract).remove(input.path.id);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(PageNotFound, PageRoot, PageHeld)
  .withScopes("pages:write")
  .withTags("pages")
  .withSpec({ summary: "Delete a page" });

/**
 * Writes what a page is made of, whole: its kind, the kind's config, and
 * its blocks, each list under the name of the part of the page it fills.
 * The body names the revision its caller read, and a page that has been
 * written since is a 409 that carries the revision it has come to, with
 * nothing written. A body with no revision writes over whatever is held.
 * A page that is published shows what was written at once.
 *
 * The preset holds a block to its envelope and no further: an API that
 * has a schema for the config of a kind, or the payload of a type of
 * block, replaces this endpoint with one of its own that checks first.
 */
export const putPagesByIdContent = apiary
  .PUT("/pages/{id}/content", { path: pagePath, body: pageContent }, page)
  .handle((ctx, input) =>
    ctx.resolve(PagesContract).write(input.path.id, input.body),
  )
  .withExceptions(PageNotFound, PageStale)
  .withScopes("pages:write")
  .withTags("pages")
  .withSpec({ summary: "Write what a page is made of" });

/**
 * Publishes a page: it is on the site once every page above it is
 * published too. One published already is left as it was, and returned.
 */
export const putPagesByIdPublished = apiary
  .PUT("/pages/{id}/published", { path: pagePath }, page)
  .handle((ctx, input) => ctx.resolve(PagesContract).publish(input.path.id))
  .withExceptions(PageNotFound)
  .withScopes("pages:write")
  .withTags("pages")
  .withSpec({ summary: "Publish a page" });

/**
 * Takes a page off the site, and with it every page under it, each kept
 * as it is. One that is a draft already is left as it was, and returned.
 */
export const deletePagesByIdPublished = apiary
  .DELETE("/pages/{id}/published", { path: pagePath }, page)
  .handle((ctx, input) => ctx.resolve(PagesContract).unpublish(input.path.id))
  .withExceptions(PageNotFound)
  .withScopes("pages:write")
  .withTags("pages")
  .withSpec({ summary: "Unpublish a page" });

/**
 * Moves a page under another, or within the page it is under, to stand
 * at an index among the pages there, or after them all. Every page under
 * it goes with it, and the pages it leaves and joins close up and make
 * room. Returns the page where it now stands.
 *
 * A page or a page to be under that is not there is a 404, which carries
 * the id of the one that is missing. The root is not moved, no page is
 * moved under itself or a page under it, and no page is moved to where
 * its slug is taken: each is a 409.
 */
export const putPagesByIdPosition = apiary
  .PUT("/pages/{id}/position", { path: pagePath, body: pageMove }, page)
  .handle((ctx, input) =>
    ctx.resolve(PagesContract).move(input.path.id, input.body),
  )
  .withExceptions(PageNotFound, PageRoot, PageWithin, PathTaken)
  .withScopes("pages:write")
  .withTags("pages")
  .withSpec({ summary: "Move a page" });
