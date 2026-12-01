import { databaseSchema } from "./schema";

const { queries } = databaseSchema.validators;

/**
 * The row of a role, with the scopes it grants: each row of
 * `users.roles.list`, and what `users.roles.save` returns.
 */
export const roleRow = queries["users.roles.list"].row;

/** What `users.roles.save` takes: the name of a role, and what is written of it. */
export const roleArguments = queries["users.roles.save"].arguments;
