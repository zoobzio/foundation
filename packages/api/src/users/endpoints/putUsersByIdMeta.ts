import { problem, user, userMeta, userPath } from "@zoobzio/schema/wire";
import { toUserMetaArguments } from "@zoobzio/utils/dao";
import { apiary } from "open-apiary";

import { fetchUser, noUser } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Replaces what the site keeps with a user, whole. The preset holds it to
 * a JSON object and no further: an API that has a schema for it replaces
 * this endpoint with one of its own that checks the body first.
 */
export default apiary
  .PUT("/users/{id}/meta", { path: userPath, body: userMeta }, user)
  .handle(async (ctx, input) => {
    const db = ctx.resolve(UsersDatabaseContract);
    const { id } = input.path;
    const row = await db.users.meta.first(
      toUserMetaArguments(input.path, input.body),
    );
    if (row === null) {
      throw noUser(id);
    }
    return fetchUser(db, id);
  })
  .withErrors({ 404: problem })
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Replace the meta of a user" });
