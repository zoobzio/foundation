import { problem, user, userBody, userPath } from "@zoobzio/schema/wire";
import { toUserArguments } from "@zoobzio/utils/dao";
import { apiary } from "open-apiary";

import { conflict } from "../../lib/problem";
import { UNIQUE_VIOLATION, stateOf } from "../../lib/sqlstate";
import { fetchUser, noUser } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Writes what a user is known by: the email, the name, and the picture,
 * each as given, null to clear it. An email that another user has is a 409.
 */
export default apiary
  .PUT("/users/{id}", { path: userPath, body: userBody }, user)
  .handle(async (ctx, input) => {
    const db = ctx.resolve(UsersDatabaseContract);
    const { id } = input.path;
    try {
      const row = await db.users.update.first(
        toUserArguments(input.path, input.body),
      );
      if (row === null) {
        throw noUser(id);
      }
    } catch (error) {
      if (stateOf(error) === UNIQUE_VIOLATION) {
        throw conflict(`a user has the email ${input.body.email} already`);
      }
      throw error;
    }
    return fetchUser(db, id);
  })
  .withErrors({ 404: problem, 409: problem })
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Update a user" });
