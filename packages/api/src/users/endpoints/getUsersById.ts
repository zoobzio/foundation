import { problem, user, userPath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";

import { fetchUser } from "../../lib/users";
import { UsersDatabaseContract } from "../contracts/database";

/** Returns one user. A missing user is a 404. */
export default apiary
  .GET("/users/{id}", { path: userPath }, user)
  .handle((ctx, input) =>
    fetchUser(ctx.resolve(UsersDatabaseContract), input.path.id),
  )
  .withErrors({ 404: problem })
  .withScopes("users:read")
  .withTags("users")
  .withSpec({ summary: "Get a user" });
