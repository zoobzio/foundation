import { z } from "zod";

/**
 * What a form of a role holds: its description, as the text of its field.
 * An empty field is a role with none.
 */
export const roleForm = z.object({
  description: z.string(),
});
