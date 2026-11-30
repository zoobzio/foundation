import { z } from "zod";

/** The body of an error response: a code to branch on, and a sentence. */
export const problem = z
  .object({
    error: z.string().meta({
      description: "A code to branch on.",
      examples: ["not_found"],
    }),
    message: z.string().meta({ description: "A sentence, for a person." }),
  })
  .meta({ description: "What an error answers with." });
