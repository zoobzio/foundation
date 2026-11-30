import type { User, UserBareRow, UserRow } from "@zoobzio/schema/types";

import { toMeta, toNames } from "./util";

/**
 * Makes the user the API answers with from a row. It takes the row of any
 * query of the users: one that gathered no roles and no scopes, as a write
 * returns, is a user who has none yet.
 */
export const toUser = (
  row: UserBareRow & Partial<Pick<UserRow, "roles" | "scopes">>,
): User => ({
  id: row.id,
  email: row.email,
  name: row.name,
  picture: row.picture,
  meta: toMeta(row.meta),
  disabledAt: row.disabled_at?.toISOString() ?? null,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
  roles: toNames(row.roles ?? []),
  scopes: toNames(row.scopes ?? []),
});
