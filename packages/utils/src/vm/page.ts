import type { PageBody, PageForm } from "@zoobzio/schema/types";

import { written } from "./util";

/**
 * Makes what a form of a page holds from a page, whole or as a node of the
 * tree: an empty field for no description.
 */
export const toPageForm = (
  page: Pick<PageBody, "slug" | "title" | "nav"> & {
    description: string | null;
  },
): PageForm => ({
  slug: page.slug,
  title: page.title,
  description: page.description ?? "",
  nav: page.nav,
});

/**
 * Makes the body of a write from a form of a page: its text trimmed, and
 * null for an empty description.
 */
export const toPageBody = (form: PageForm): PageBody => ({
  slug: form.slug.trim(),
  title: form.title.trim(),
  description: written(form.description),
  nav: form.nav,
});
