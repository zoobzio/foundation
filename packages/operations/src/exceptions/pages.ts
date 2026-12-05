import { apiary } from "open-apiary";
import { z } from "zod";

/**
 * No page has the id. The problem carries the id that the call named: at
 * an endpoint that names two, the page and the page it is to be under, it
 * says which is not there.
 */
export class PageNotFound extends apiary.exception("page_not_found", 404, {
  extensions: z.object({ id: z.string() }),
}) {}

/**
 * A page beside it has the slug already, so the path is another page's.
 * A form marks its slug by the code. The problem does not carry the slug:
 * the request has it.
 */
export class PathTaken extends apiary.exception("path_taken", 409) {}

/**
 * The page has been written since the revision the write named, and
 * nothing was written. The problem carries the revision the page has come
 * to, for a client that reads the page again and asks its user what to
 * keep.
 */
export class PageStale extends apiary.exception("page_stale", 409, {
  extensions: z.object({ revision: z.number() }),
}) {}

/**
 * The page is the root, which is neither removed, moved, nor given a
 * slug: it is the site's home, at `/`.
 */
export class PageRoot extends apiary.exception("page_root", 409) {}

/**
 * The page holds others, and is not removed from over them. The problem
 * carries how many are under it, each to be moved or removed first.
 */
export class PageHeld extends apiary.exception("page_held", 409, {
  extensions: z.object({ held: z.number() }),
}) {}

/**
 * The move names the page itself, or a page under it, as the page to be
 * under: a page is not moved into what it holds.
 */
export class PageWithin extends apiary.exception("page_within", 409) {}
