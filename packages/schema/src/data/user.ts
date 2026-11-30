import { usersSchema } from "./schema";

const { queries } = usersSchema.validators;

/**
 * The row of a user, with the roles they hold and every scope they have:
 * what `users.fetch` returns, and each row of `users.list`.
 */
export const userRow = queries["users.fetch"].row;

/**
 * The row of a user with no role and no scope gathered: the columns of the
 * table alone, as `users.create` and `users.update` return them.
 */
export const userBareRow = queries["users.create"].row;

/** What `users.create` takes: what a new user is known by. */
export const userDraftArguments = queries["users.create"].arguments;

/** What `users.update` takes: whom, and what they are known by. */
export const userArguments = queries["users.update"].arguments;

/** What `users.meta` takes: whom, and what the site keeps with them. */
export const userMetaArguments = queries["users.meta"].arguments;
