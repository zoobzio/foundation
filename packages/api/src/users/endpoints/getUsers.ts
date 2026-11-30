import { users } from "@zoobzio/schema/wire";
import { toUser } from "@zoobzio/utils/dto";
import { apiary } from "open-apiary";

import { UsersDatabaseContract } from "../contracts/database";

/** Lists every user, in the order they were made. */
export default apiary
  .GET("/users", {}, users)
  .handle(async (ctx) => {
    const rows = await ctx.resolve(UsersDatabaseContract).users.list();
    return rows.map(toUser);
  })
  .withScopes("users:read")
  .withTags("users")
  .withSpec({ summary: "List users" });
