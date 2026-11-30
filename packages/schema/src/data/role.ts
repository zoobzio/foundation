import { usersSchema } from "./schema";

const { queries } = usersSchema.validators;

/**
 * The row of a role, with the scopes it grants: each row of
 * `users.roles.list`.
 */
export const roleRow = queries["users.roles.list"].row;

/**
 * The row of a role with no scope gathered: the columns of the table
 * alone, as `users.roles.save` returns them.
 */
export const roleBareRow = queries["users.roles.save"].row;

/** What `users.roles.save` takes: the name of a role, and what is written of it. */
export const roleArguments = queries["users.roles.save"].arguments;
