// The endpoints over the saved views of the caller.
import {
  view,
  viewBody,
  viewPath,
  views,
  viewsPath,
} from "@zoobzio/schema/wire";
import { NotFoundException, apiary } from "open-apiary";
import { z } from "zod";

import { ViewsContract } from "../contracts/views";

/**
 * Lists the views the caller has saved of one list, in the order they were
 * saved: none, for a list they have saved no view of. A payload comes back
 * as it was stored, and one its list no longer reads is for the client to
 * set aside, as `@zoobzio/views` does.
 */
export const getViewsBySurface = apiary
  .GET("/views/{surface}", { path: viewsPath }, views)
  .withAuth()
  .handle((ctx, input) => ctx.resolve(ViewsContract).list(input.path.surface))
  .withTags("views")
  .withSpec({ summary: "List the caller's views of a surface" });

/**
 * Saves a view of the caller's under the id of the route: a new one is
 * written, and one of theirs there is takes the new name and payload. The
 * view of another user under the same id is theirs, and is not touched.
 *
 * The preset takes any list and any JSON payload: an API that names its
 * lists, or has a schema for a payload, replaces this endpoint with one of
 * its own that checks first.
 */
export const putViewsBySurfaceById = apiary
  .PUT("/views/{surface}/{id}", { path: viewPath, body: viewBody }, view)
  .withAuth()
  .handle((ctx, input) =>
    ctx.resolve(ViewsContract).save(input.path, input.body),
  )
  .withTags("views")
  .withSpec({ summary: "Save a view of the caller's" });

/**
 * Removes a view of the caller's. One that is not theirs is a 404, and is
 * left as it is. The status is 204, with no body.
 */
export const deleteViewsBySurfaceById = apiary
  .DELETE("/views/{surface}/{id}", { path: viewPath }, z.undefined())
  .withAuth()
  .handle(async (ctx, input) => {
    await ctx.resolve(ViewsContract).remove(input.path);
    return undefined;
  })
  .withStatus(204)
  .withExceptions(NotFoundException)
  .withTags("views")
  .withSpec({ summary: "Delete a view of the caller's" });
