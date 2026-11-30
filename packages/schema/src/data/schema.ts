import { contract as users } from "@zoobzio/database/users";
import { contract as views } from "@zoobzio/database/views";
import { defineSchema } from "bezoar";

/**
 * The schema of the users preset of `@zoobzio/database`: the validators
 * that bezoar builds from its contract. `validators.queries` holds the
 * `arguments` and the `row` of every query, by name, for one this package
 * gives no name of its own.
 */
export const usersSchema = defineSchema(users);

/**
 * The schema of the views preset of `@zoobzio/database`. Its contract holds
 * the queries of the users too, since the preset extends that one.
 */
export const viewsSchema = defineSchema(views);
