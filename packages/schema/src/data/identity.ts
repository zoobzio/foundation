import { databaseSchema } from "./schema";

const { queries } = databaseSchema.validators;

/** The row of an identity: each row of `identities.list`. */
export const identityRow = queries["identities.list"].row;

/** What `identities.unlink` takes: a user, and the key of an identity of theirs. */
export const identityKeyArguments = queries["identities.unlink"].arguments;
