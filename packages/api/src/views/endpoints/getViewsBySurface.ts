import { problem, views, viewsPath } from "@zoobzio/schema/wire";
import { toView } from "@zoobzio/utils/dto";
import { apiary } from "open-apiary";

import { schemaOf, userOf } from "../../lib/views";
import { ViewsDatabaseContract } from "../contracts/database";

/**
 * Lists the views the caller has saved of one list, in the order they were
 * saved. A payload comes back as it was stored: one that the schema of the
 * surface has since outgrown is for the client to set aside, as
 * `@zoobzio/views` does.
 */
export default apiary
  .GET("/views/{surface}", { path: viewsPath }, views)
  .handle(async (ctx, input) => {
    const user = userOf(ctx);
    const { surface } = input.path;
    schemaOf(ctx, surface);
    const rows = await ctx
      .resolve(ViewsDatabaseContract)
      .views.list({ user, surface });
    return rows.map(toView);
  })
  .withErrors({ 401: problem, 404: problem })
  .withTags("views")
  .withSpec({ summary: "List the caller's views of a surface" });
