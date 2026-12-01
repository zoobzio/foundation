import type { Role, RoleRow } from "@zoobzio/schema/types";

import { toNames } from "./util";

/** Makes the role the API answers with from a row, with the scopes it grants. */
export const toRole = (row: RoleRow): Role => ({
  name: row.name,
  description: row.description,
  scopes: toNames(row.scopes),
});
