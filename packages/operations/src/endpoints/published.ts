// The endpoints a site reads its pages by: those that are on the site,
// with no caller asked for. A page is on the site when it and every page
// above it are published.
import {
  pageAddress,
  publishedNode,
  publishedPage,
} from "@zoobzio/schema/wire";
import { NotFoundException, apiary } from "open-apiary";

import { PublishedPagesContract } from "../contracts/pages";

/**
 * Returns the tree of the pages that are on the site: the root, with
 * every page under the page it is under, each level in its order. It is
 * what a menu lists, and what a build of the site names its pages from.
 * A node says what its page is known by, and not what it is made of. A
 * site whose home is a draft shows no page, and is a 404. It asks for no
 * caller.
 */
export const getPublishedTree = apiary
  .GET("/published/tree", {}, publishedNode)
  .handle((ctx) => ctx.resolve(PublishedPagesContract).tree())
  .withExceptions(NotFoundException)
  .withTags("published")
  .withSpec({ summary: "Get the tree of the pages on the site" });

/**
 * Returns the page a path answers to, with what it is made of, as the
 * site draws it: `/` is the root. A slash at the end of the path is not
 * part of it. A page whose path holds a parameter, `/people/:id`, answers
 * to any one step there, `/people/ada`, and comes back with `params`
 * `{ id: "ada" }`: a page at that very path is taken first.
 * A path no page answers is a 404, and so is one whose page is a draft, or
 * under a draft: a visitor is not told which. It asks for no caller.
 */
export const getPublishedPage = apiary
  .GET("/published/page", { query: pageAddress }, publishedPage)
  .handle((ctx, input) =>
    ctx.resolve(PublishedPagesContract).resolve(input.query.path),
  )
  .withExceptions(NotFoundException)
  .withTags("published")
  .withSpec({ summary: "Get the page on the site at a path" });
