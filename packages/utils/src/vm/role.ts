import type { RoleBody, RoleForm, RoleRecord } from "@zoobzio/schema/types";

import { written } from "./util";

/** Makes what a form of a role holds from a role: an empty field for a null. */
export const toRoleForm = (role: RoleRecord): RoleForm => ({
  description: role.description ?? "",
});

/** Makes the body of a write from a form of a role: null for an empty field. */
export const toRoleBody = (form: RoleForm): RoleBody => ({
  description: written(form.description),
});
