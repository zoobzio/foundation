import { contract } from "@zoobzio/database";
import { defineSchema } from "bezoar";

/**
 * The schema of the preset of `@zoobzio/database`: the validators that
 * bezoar builds from its contract. `validators.queries` holds the
 * `arguments` and the `row` of every query, by name, for one this package
 * gives no name of its own.
 */
export const databaseSchema = defineSchema(contract);
