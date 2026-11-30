import type { z } from "zod";

/**
 * The lists of the site that take views, each by the schema of the payload
 * of its views. The database holds a payload to no shape, so it is checked
 * here, before it is saved.
 */
export interface ViewSurfaces {
  /**
   * The schema of the payload of a view of one surface, or nothing for a
   * surface that the site does not have, which the endpoints answer with a
   * 404.
   */
  schema(surface: string): z.ZodType | undefined;
}
