import type { Context } from "open-apiary";

import { z } from "zod";

import { ViewSurfacesContract } from "../views/contracts/surfaces";
import { anonymous, missing } from "./problem";

/** What the preset reads of a caller: the id of the user they are. */
const Caller = z.object({ user: z.uuid() });

/**
 * The id of the user that calls. A view is its user's own, so every
 * endpoint of the preset needs one. The server puts it on the caller it
 * builds from a request, as `user`: the `id` that `identities.user` of
 * `@zoobzio/database/users` returns.
 *
 * @throws ApiaryError 401 when the caller has no `user` that is a UUID.
 */
export const userOf = (ctx: Context): string => {
  const caller = Caller.safeParse(ctx.caller);
  if (!caller.success) {
    throw anonymous("the caller is no user of the site");
  }
  return caller.data.user;
};

/**
 * The schema of the payload of the views of a surface.
 *
 * @throws ApiaryError 404 when the site has no such surface.
 */
export const schemaOf = (ctx: Context, surface: string): z.ZodType => {
  const schema = ctx.resolve(ViewSurfacesContract).schema(surface);
  if (schema === undefined) {
    throw missing(`no surface named ${surface}`);
  }
  return schema;
};
