import { roles } from "@zoobzio/schema/wire";
import { toRole } from "@zoobzio/utils/dto";
import { apiary } from "open-apiary";

import { UsersDatabaseContract } from "../contracts/database";

/** Lists the roles of the site, by name, each with the scopes it grants. */
export default apiary
  .GET("/roles", {}, roles)
  .handle(async (ctx) => {
    const rows = await ctx.resolve(UsersDatabaseContract).users.roles.list();
    return rows.map(toRole);
  })
  .withScopes("roles:read")
  .withTags("roles")
  .withSpec({ summary: "List roles" });
