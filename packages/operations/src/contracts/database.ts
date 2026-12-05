import type { Database } from "../types/database";

import { apiary } from "open-apiary";

/**
 * The contract of the database of the preset. The preset ships no class
 * for it: an API that takes the preset fills it.
 *
 * ```ts
 * // src/providers/database.ts of the API
 * export default class AppDatabase implements Database {
 *   static readonly contract = DatabaseContract;
 *
 *   readonly users = db.users;
 *   readonly identities = db.identities;
 *   readonly views = db.views;
 *   readonly pages = db.pages;
 * }
 * ```
 */
export const DatabaseContract = apiary.contract<Database>("zoobzio.database");
