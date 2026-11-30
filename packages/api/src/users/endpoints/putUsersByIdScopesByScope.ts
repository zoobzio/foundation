import { problem, userScopePath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { FOREIGN_KEY_VIOLATION, stateOf } from "../../lib/sqlstate";
import { noUser } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Grants a user a scope of their own, beside those of their roles. One
 * granted already is left as it is. The status is 204, with no body.
 */
export default apiary
  .PUT("/users/{id}/scopes/{scope}", { path: userScopePath }, z.undefined())
  .handle(async (ctx, input) => {
    try {
      await ctx.resolve(UsersDatabaseContract).users.grant(input.path);
    } catch (error) {
      if (stateOf(error) === FOREIGN_KEY_VIOLATION) {
        throw noUser(input.path.id);
      }
      throw error;
    }
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 404: problem })
  .withScopes("roles:write")
  .withTags("users", "roles")
  .withSpec({ summary: "Grant a scope to a user" });
