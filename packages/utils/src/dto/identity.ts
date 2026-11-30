import type { Identity, IdentityRow } from "@zoobzio/schema/types";

import { toMeta } from "./util";

/** Makes the identity the API answers with from a row. */
export const toIdentity = (row: IdentityRow): Identity => ({
  issuer: row.issuer,
  subject: row.subject,
  meta: toMeta(row.meta),
  signedInAt: row.signed_in_at?.toISOString() ?? null,
  createdAt: row.created_at.toISOString(),
});
