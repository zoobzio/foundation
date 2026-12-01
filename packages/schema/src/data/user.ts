import { databaseSchema } from "./schema";

const { queries } = databaseSchema.validators;

/**
 * The row of a user, with the roles they hold and every scope they have:
 * what every query of the users returns, a read or a write.
 */
export const userRow = queries["users.fetch"].row;

/** What `users.create` takes: what a new user is known by. */
export const userDraftArguments = queries["users.create"].arguments;

/** What `users.update` takes: whom, and what they are known by. */
export const userArguments = queries["users.update"].arguments;

/** What `users.meta` takes: whom, and what the site keeps with them. */
export const userMetaArguments = queries["users.meta"].arguments;
