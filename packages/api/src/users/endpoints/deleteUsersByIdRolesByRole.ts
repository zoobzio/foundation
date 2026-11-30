import { problem, userRolePath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { missing } from "../../lib/problem";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Takes a role from a user. A role they do not hold is a 404. The status
 * is 204, with no body.
 */
export default apiary
  .DELETE("/users/{id}/roles/{role}", { path: userRolePath }, z.undefined())
  .handle(async (ctx, input) => {
    const { id, role } = input.path;
    const db = ctx.resolve(UsersDatabaseContract);
    if ((await db.users.unassign(input.path)) === 0) {
      throw missing(`the user ${id} does not hold the role ${role}`);
    }
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 404: problem })
  .withScopes("roles:write")
  .withTags("users", "roles")
  .withSpec({ summary: "Take a role from a user" });
