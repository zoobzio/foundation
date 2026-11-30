import type { RoleArguments, RoleBody, RolePath } from "@zoobzio/schema/types";

/** Makes what `users.roles.save` takes from the path of a role and what is written of it. */
export const toRoleArguments = (
  path: RolePath,
  body: RoleBody,
): RoleArguments => ({
  name: path.name,
  description: body.description,
});
