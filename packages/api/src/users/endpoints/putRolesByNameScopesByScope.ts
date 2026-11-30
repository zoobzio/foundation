import { problem, roleScopePath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { FOREIGN_KEY_VIOLATION, stateOf } from "../../lib/sqlstate";
import { noRole } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Has a role grant a scope, to everyone who holds it. A scope it grants
 * already is left as it is. The status is 204, with no body.
 */
export default apiary
  .PUT("/roles/{name}/scopes/{scope}", { path: roleScopePath }, z.undefined())
  .handle(async (ctx, input) => {
    try {
      await ctx.resolve(UsersDatabaseContract).users.roles.grant(input.path);
    } catch (error) {
      if (stateOf(error) === FOREIGN_KEY_VIOLATION) {
        throw noRole(input.path.name);
      }
      throw error;
    }
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 404: problem })
  .withScopes("roles:write")
  .withTags("roles")
  .withSpec({ summary: "Grant a scope to a role" });
