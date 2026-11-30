import { identities, problem, userPath } from "@zoobzio/schema/wire";
import { toIdentity } from "@zoobzio/utils/dto";
import { apiary } from "open-apiary";

import { fetchUser } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Lists the ways a user signs in, in the order they were linked. A user
 * with none has been invited and has yet to sign in.
 */
export default apiary
  .GET("/users/{id}/identities", { path: userPath }, identities)
  .handle(async (ctx, input) => {
    const db = ctx.resolve(UsersDatabaseContract);
    await fetchUser(db, input.path.id);
    const rows = await db.identities.list(input.path);
    return rows.map(toIdentity);
  })
  .withErrors({ 404: problem })
  .withScopes("users:read")
  .withTags("users")
  .withSpec({ summary: "List the identities of a user" });
