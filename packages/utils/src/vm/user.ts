import type { User, UserBody, UserForm } from "@zoobzio/schema/types";

import { written } from "./util";

/** Makes what a form of a user holds from a user: an empty field for a null. */
export const toUserForm = (user: User): UserForm => ({
  email: user.email ?? "",
  name: user.name ?? "",
  picture: user.picture ?? "",
});

/** Makes the body of a write from a form of a user: null for an empty field. */
export const toUserBody = (form: UserForm): UserBody => ({
  email: written(form.email),
  name: written(form.name),
  picture: written(form.picture),
});
