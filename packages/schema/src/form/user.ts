import { z } from "zod";

/**
 * What a form of a user holds: what they are known by, each as the text of
 * its field. An empty field is one that is cleared.
 */
export const userForm = z.object({
  email: z.union([z.email(), z.literal("")]),
  name: z.string(),
  picture: z.string(),
});
