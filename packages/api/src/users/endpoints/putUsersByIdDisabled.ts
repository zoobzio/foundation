import { problem, user, userPath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";

import { fetchUser } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Shuts a user out, and keeps them and what is theirs. One shut out
 * already is left as they were, and returned.
 */
export default apiary
  .PUT("/users/{id}/disabled", { path: userPath }, user)
  .handle(async (ctx, input) => {
    const db = ctx.resolve(UsersDatabaseContract);
    await db.users.disable(input.path);
    return fetchUser(db, input.path.id);
  })
  .withErrors({ 404: problem })
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Disable a user" });
