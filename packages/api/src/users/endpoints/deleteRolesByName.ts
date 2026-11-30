import { problem, rolePath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { noRole } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Removes a role, from the site and from every user who held it. The
 * status is 204, with no body.
 */
export default apiary
  .DELETE("/roles/{name}", { path: rolePath }, z.undefined())
  .handle(async (ctx, input) => {
    const db = ctx.resolve(UsersDatabaseContract);
    if ((await db.users.roles.delete(input.path)) === 0) {
      throw noRole(input.path.name);
    }
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 404: problem })
  .withScopes("roles:write")
  .withTags("roles")
  .withSpec({ summary: "Delete a role" });
