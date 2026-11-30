import { identityKey, problem, userPath } from "@zoobzio/schema/wire";
import { apiary } from "open-apiary";
import { z } from "zod";

import { missing } from "../../lib/problem";
import { UsersDatabaseContract } from "../contracts/database";

/**
 * Removes one of a user's identities: they no longer sign in with it. The
 * issuer and the subject are in the query, since an issuer is often a URL.
 * An identity that is not this user's is a 404, and is left as it is. The
 * status is 204, with no body.
 */
export default apiary
  .DELETE(
    "/users/{id}/identities",
    { path: userPath, query: identityKey },
    z.undefined(),
  )
  .handle(async (ctx, input) => {
    const db = ctx.resolve(UsersDatabaseContract);
    const { issuer, subject } = input.query;
    const identities = await db.identities.list(input.path);
    if (
      !identities.some(
        (identity) =>
          identity.issuer === issuer && identity.subject === subject,
      )
    ) {
      throw missing(
        `the user ${input.path.id} has no identity ${subject} of ${issuer}`,
      );
    }
    await db.identities.unlink({ issuer, subject });
    return undefined;
  })
  .withStatus(204)
  .withErrors({ 404: problem })
  .withScopes("users:write")
  .withTags("users")
  .withSpec({ summary: "Unlink an identity of a user" });
