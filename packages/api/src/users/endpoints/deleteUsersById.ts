import { problem, userPath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { noUser } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Removes a user, and with them their identities, their roles, their
 * grants, and whatever else of the site goes when they do. The status is
 * 204, with no body.
 */
export default apiary
  .DELETE("/users/{id}", { path: userPath }, z.undefined())
  .handle(async (ctx, input) => {
    const { id } = input.path;
    if ((await ctx.resolve(UsersDatabaseContract).users.delete({ id })) === 0) {
      throw noUser(id);
    }
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 404: problem })
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Delete a user" });
