import type { contract } from "@zoobzio/database";
import type { Groups } from "bezoar";

/**
 * The database of the preset: the queries of `@zoobzio/database`, by
 * group. The preset leaves its contract open, and the API that takes the
 * preset fills it with a class under its `providers/` that holds the groups
 * of its own database, which has them when its `bezoar.config.ts` names
 * that preset.
 */
export type Database = Pick<
  Groups<typeof contract>,
  "users" | "identities" | "views" | "pages"
>;
