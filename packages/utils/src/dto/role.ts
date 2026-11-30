import type {
  Role,
  RoleBareRow,
  RoleRecord,
  RoleRow,
} from "@zoobzio/schema/types";

import { toNames } from "./util";

/** Makes the role the API answers with from a row, with the scopes it grants. */
export const toRole = (row: RoleRow): Role => ({
  name: row.name,
  description: row.description,
  scopes: toNames(row.scopes),
});

/** Makes a role as it is written from the row a save returns. */
export const toRoleRecord = (row: RoleBareRow): RoleRecord => ({
  name: row.name,
  description: row.description,
});
