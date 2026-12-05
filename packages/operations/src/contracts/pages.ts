import type { PagesProvider, PublishedPagesProvider } from "../types/pages";

import { apiary } from "open-apiary";

/**
 * The contract of the pages of a site, as whoever keeps them reads and
 * writes them. The preset fills it with a class over the database, and an
 * API that takes the preset puts one of its own under `providers/` to
 * replace it.
 */
export const PagesContract = apiary.contract<PagesProvider>("zoobzio.pages");

/**
 * The contract of the pages that are on the site, as a visitor reads
 * them. The preset fills it with a class over the same database. An API
 * that reads for its visitors by a role of their own, one that may read
 * the pages and write none, puts a class of its own under `providers/`,
 * over the queries of that role.
 */
export const PublishedPagesContract = apiary.contract<PublishedPagesProvider>(
  "zoobzio.pages.published",
);
