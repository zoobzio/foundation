import type { UsersDatabase } from "../types/database";

import { apiary } from "open-apiary";

/**
 * The contract of the database of the users preset. The preset ships no
 * class for it: an API that takes the preset fills it.
 *
 * ```ts
 * // src/services/users.ts of the API
 * export default class Users implements UsersDatabase {
 *   static readonly contract = UsersDatabaseContract;
 *
 *   readonly users = db.users;
 *   readonly identities = db.identities;
 * }
 * ```
 */
export const UsersDatabaseContract = apiary.contract<UsersDatabase>(
  "zoobzio.users.database",
);
