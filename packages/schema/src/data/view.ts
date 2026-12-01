import { databaseSchema } from "./schema";

const { queries } = databaseSchema.validators;

/**
 * The row of a view: each row of `views.list`, and what `views.save`
 * returns.
 */
export const viewRow = queries["views.list"].row;

/** What `views.save` takes: whose view, of which list, and what it holds. */
export const viewArguments = queries["views.save"].arguments;
