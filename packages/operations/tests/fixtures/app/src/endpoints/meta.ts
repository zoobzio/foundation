import { DatabaseContract } from "@zoobzio/operations/contracts";
import { apiary, NotFoundException } from "open-apiary";
import { z } from "zod";

/** What this site keeps with a user. */
const Meta = z.object({ theme: z.enum(["light", "dark"]) });

/**
 * The app's own `PUT /users/{id}/meta`, which takes the place of the
 * preset's: it holds the meta to the schema of the site, and resolves the
 * database of the preset as the preset's handlers do.
 */
export default apiary
  .PUT(
    "/users/{id}/meta",
    { path: z.object({ id: z.uuid() }), body: Meta },
    Meta,
  )
  .handle(async (ctx, input) => {
    const row = await ctx
      .resolve(DatabaseContract)
      .users.meta.first({ id: input.path.id, meta: input.body });
    if (row === null) {
      throw new NotFoundException("no such user");
    }
    return input.body;
  })
  .withExceptions(NotFoundException)
  .withScopes("users:write");
