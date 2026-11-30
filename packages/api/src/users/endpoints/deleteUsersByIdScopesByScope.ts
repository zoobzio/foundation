import { problem, userScopePath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { missing } from "../../lib/problem";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Takes back a scope granted to a user alone. A scope one of their roles
 * grants is the role's, and stays: it is a 404 here, as is any scope the
 * user was not granted. The status is 204, with no body.
 */
export default apiary
  .DELETE("/users/{id}/scopes/{scope}", { path: userScopePath }, z.undefined())
  .handle(async (ctx, input) => {
    const { id, scope } = input.path;
    const db = ctx.resolve(UsersDatabaseContract);
    if ((await db.users.revoke(input.path)) === 0) {
      throw missing(`the user ${id} has no grant of ${scope} of their own`);
    }
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 404: problem })
  .withScopes("roles:write")
  .withTags("users", "roles")
  .withSpec({ summary: "Revoke a scope of a user" });
