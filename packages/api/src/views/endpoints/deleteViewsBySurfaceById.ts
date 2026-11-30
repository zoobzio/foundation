import { problem, viewPath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { missing } from "../../lib/problem";
import { schemaOf, userOf } from "../../lib/views";
import { ViewsDatabaseContract } from "../contracts/database";

/**
 * Removes a view of the caller's. One that is not theirs is a 404, and is
 * left as it is. The status is 204, with no body.
 */
export default apiary
  .DELETE("/views/{surface}/{id}", { path: viewPath }, z.undefined())
  .handle(async (ctx, input) => {
    const user = userOf(ctx);
    const { surface, id } = input.path;
    schemaOf(ctx, surface);
    const db = ctx.resolve(ViewsDatabaseContract);
    if ((await db.views.delete({ user, surface, id })) === 0) {
      throw missing(`no view ${id} of ${surface}`);
    }
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 401: problem, 404: problem })
  .withTags("views")
  .withSpec({ summary: "Delete a view of the caller's" });
