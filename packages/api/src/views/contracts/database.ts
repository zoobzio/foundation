import type { ViewsDatabase } from "../types/database";

import { apiary } from "open-apiary";

/**
 * The contract of the database of the views preset. The preset ships no
 * class for it: an API that takes the preset fills it.
 *
 * ```ts
 * // src/services/views.ts of the API
 * export default class Views implements ViewsDatabase {
 *   static readonly contract = ViewsDatabaseContract;
 *
 *   readonly views = db.views;
 * }
 * ```
 */
export const ViewsDatabaseContract = apiary.contract<ViewsDatabase>(
  "zoobzio.views.database",
);
