import { z } from "zod";

import { pageSlug } from "../wire/page";

/**
 * What a form of a page holds: what the page is known by, each as its
 * field holds it. The slug is one step of an address, and empty for the
 * root alone, which the API holds it to; an empty description is one that
 * is cleared.
 */
export const pageForm = z.object({
  slug: z.union([pageSlug, z.literal("")]),
  title: z.string().min(1),
  description: z.string(),
  nav: z.boolean(),
});
