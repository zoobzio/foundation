import { problem, user, userPath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";

import { fetchUser } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Lets a disabled user back in. One who is not shut out is left as they
 * were, and returned.
 */
export default apiary
  .DELETE("/users/{id}/disabled", { path: userPath }, user)
  .handle(async (ctx, input) => {
    const db = ctx.resolve(UsersDatabaseContract);
    await db.users.enable(input.path);
    return fetchUser(db, input.path.id);
  })
  .withErrors({ 404: problem })
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Enable a user" });
