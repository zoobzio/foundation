import type { User, UserRow } from "@zoobzio/schema/types";

import { toMeta, toNames } from "./util";

/**
 * Makes the user the API answers with from a row: that of any query of the
 * users, a read or a write, since each returns the same one.
 */
export const toUser = (row: UserRow): User => ({
  id: row.id,
  email: row.email,
  name: row.name,
  picture: row.picture,
  meta: toMeta(row.meta),
  disabledAt: row.disabled_at?.toISOString() ?? null,
  createdAt: row.created_at.toISOString(),
  updatedAt: row.updated_at.toISOString(),
  roles: toNames(row.roles),
  scopes: toNames(row.scopes),
});
