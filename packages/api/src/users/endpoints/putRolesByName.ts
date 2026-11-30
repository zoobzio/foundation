import { roleBody, rolePath, roleRecord } from "@zoobzio/schema/wire";
import { toRoleArguments } from "@zoobzio/utils/dao";
import { toRoleRecord } from "@zoobzio/utils/dto";
import { apiary } from "open-apiary";

import { UsersDatabaseContract } from "../contracts/database";

/**
 * Writes a role under the name of the route: a new one, or the description
 * of one there is. The scopes it grants are left as they are.
 */
export default apiary
  .PUT("/roles/{name}", { path: rolePath, body: roleBody }, roleRecord)
  .handle(async (ctx, input) => {
    const row = await ctx
      .resolve(UsersDatabaseContract)
      .users.roles.save.first(toRoleArguments(input.path, input.body));
    if (row === null) {
      throw new Error("users.roles.save returned no row");
    }
    return toRoleRecord(row);
  })
  .withScopes("roles:write")
  .withTags("roles")
  .withSpec({ summary: "Save a role" });
