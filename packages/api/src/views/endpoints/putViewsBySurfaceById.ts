import { problem, view, viewBody, viewPath } from "@zoobzio/schema/wire";
import { toView } from "@zoobzio/utils/dto";
import { toViewArguments } from "@zoobzio/utils/dao";
import { apiary } from "open-apiary";
import { z } from "zod";

import { invalid } from "../../lib/problem";
import { schemaOf, userOf } from "../../lib/views";
import { ViewsDatabaseContract } from "../contracts/database";

/**
 * Saves a view of the caller's under the id of the route: a new one is
 * written, and one of theirs there is takes the new name and payload. The
 * payload is held to the schema of its surface, and is saved as the schema
 * returns it. The view of another user under the same id is theirs, and is
 * not touched.
 */
export default apiary
  .PUT("/views/{surface}/{id}", { path: viewPath, body: viewBody }, view)
  .handle(async (ctx, input) => {
    const user = userOf(ctx);
    const { surface } = input.path;
    const payload = schemaOf(ctx, surface).safeParse(input.body.payload);
    if (!payload.success) {
      throw invalid(
        `the payload is no view of ${surface}: ${z.prettifyError(payload.error)}`,
      );
    }
    const row = await ctx
      .resolve(ViewsDatabaseContract)
      .views.save.first(
        toViewArguments(user, input.path, input.body, payload.data),
      );
    if (row === null) {
      throw new Error("views.save returned no row");
    }
    return toView(row);
  })
  .withErrors({ 400: problem, 401: problem, 404: problem })
  .withTags("views")
  .withSpec({ summary: "Save a view of the caller's" });
