import { problem, user, userDraft } from "@zoobzio/schema/wire";
import { toUser } from "@zoobzio/utils/dto";
import { toUserDraftArguments } from "@zoobzio/utils/dao";
import { apiary } from "open-apiary";

import { conflict } from "../../lib/problem";
import { UNIQUE_VIOLATION, stateOf } from "../../lib/sqlstate";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Makes a user: one invited by their email, before they have signed in.
 * They hold no role and no scope yet. An email that a user has already, in
 * any case of its letters, is a 409.
 */
export default apiary
  .POST("/users", { body: userDraft }, user)
  .handle(async (ctx, input) => {
    const db = ctx.resolve(UsersDatabaseContract);
    try {
      const row = await db.users.create.first(toUserDraftArguments(input.body));
      if (row === null) {
        throw new Error("users.create returned no row");
      }
      return toUser(row);
    } catch (error) {
      if (stateOf(error) === UNIQUE_VIOLATION) {
        throw conflict(`a user has the email ${input.body.email} already`);
      }
      throw error;
    }
  })
  .withErrors({ 409: problem })
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Create a user" });
