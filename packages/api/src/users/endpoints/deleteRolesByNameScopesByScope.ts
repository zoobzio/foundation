import { problem, roleScopePath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { missing } from "../../lib/problem";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Has a role grant a scope no longer. A scope it does not grant is a 404.
 * The status is 204, with no body.
 */
export default apiary
  .DELETE(
    "/roles/{name}/scopes/{scope}",
    { path: roleScopePath },
    z.undefined(),
  )
  .handle(async (ctx, input) => {
    const { name, scope } = input.path;
    const db = ctx.resolve(UsersDatabaseContract);
    if ((await db.users.roles.revoke(input.path)) === 0) {
      throw missing(`the role ${name} does not grant ${scope}`);
    }
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 404: problem })
  .withScopes("roles:write")
  .withTags("roles")
  .withSpec({ summary: "Revoke a scope of a role" });
