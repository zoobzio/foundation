import { usersSchema } from "./schema";

const { queries } = usersSchema.validators;

/** The row of an identity: each row of `identities.list`. */
export const identityRow = queries["identities.list"].row;

/** What `identities.unlink` takes: the key of an identity. */
export const identityKeyArguments = queries["identities.unlink"].arguments;
