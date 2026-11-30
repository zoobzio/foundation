import { problem, userRolePath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { missing } from "../../lib/problem";
import { FOREIGN_KEY_VIOLATION, stateOf } from "../../lib/sqlstate";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Gives a user a role. One they hold already is left as it is. A user or a
 * role that the site does not have is a 404. The status is 204, with no
 * body.
 *
 * What a user may do is the business of `roles:write`, not of
 * `users:write`: a caller who edits users does not thereby promote them.
 */
export default apiary
  .PUT("/users/{id}/roles/{role}", { path: userRolePath }, z.undefined())
  .handle(async (ctx, input) => {
    const { id, role } = input.path;
    try {
      await ctx.resolve(UsersDatabaseContract).users.assign(input.path);
    } catch (error) {
      if (stateOf(error) === FOREIGN_KEY_VIOLATION) {
        throw missing(`no user with id ${id}, or no role named ${role}`);
      }
      throw error;
    }
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 404: problem })
  .withScopes("roles:write")
  .withTags("users", "roles")
  .withSpec({ summary: "Assign a role to a user" });
