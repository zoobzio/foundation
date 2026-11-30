import type { contract } from "@zoobzio/database/users";
import type { Groups } from "bezoar";

/**
 * The database of the users preset: the queries of
 * `@zoobzio/database/users`, by group. The preset leaves its contract open,
 * and the API that takes the preset fills it with a class under its
 * `services/` that holds the groups of its own database, which has them
 * when its `bezoar.config.ts` names that preset.
 */
export type UsersDatabase = Pick<
  Groups<typeof contract>,
  "users" | "identities"
>;
