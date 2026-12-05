import { z } from "zod";

/**
 * A block of a page, as it is stored: the config that
 * `@zoobzio/blocks` holds a list of. `type` names the adapter that answers
 * the `payload`, `draw` is the block's own settings of its renderer, and
 * `settings` how the service treats it. This is the envelope alone: which
 * types there are, what a payload of each holds and what a renderer can be
 * told are the site's to say, in its adapters, and an API that holds a
 * block to them checks before it saves.
 */
export const block = z
  .object({
    id: z
      .string()
      .min(1)
      .meta({
        description:
          "What names the block in its list: text its maker gave it.",
        examples: ["0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f"],
      }),
    type: z
      .string()
      .min(1)
      .meta({
        description: "The adapter that answers the payload, by its key.",
        examples: ["sermons"],
      }),
    payload: z.json().meta({
      description:
        "The query the adapter answers, or the content itself: any JSON value, held to no shape here.",
      examples: [{ limit: 3 }],
    }),
    draw: z
      .record(z.string(), z.json())
      .optional()
      .meta({
        description:
          "The block's own settings of its renderer, over the adapter's: a JSON object.",
        examples: [{ columns: 3 }],
      }),
    settings: z
      .object({
        watch: z.boolean().optional().meta({
          description:
            "Whether the block is fetched again when its payload changes.",
        }),
        failure: z.enum(["isolate", "throw"]).optional().meta({
          description:
            "What the block does to a fetch of them all when it fails.",
        }),
      })
      .optional()
      .meta({ description: "How the blocks service treats the block." }),
  })
  .meta({ description: "A block of a page: a config, as it is stored." });

/**
 * A list of blocks, in the order they are drawn. An id is one block's in
 * its list.
 */
export const blocks = z.array(block).check((ctx) => {
  const seen = new Set<string>();
  ctx.value.forEach((held, index) => {
    if (seen.has(held.id)) {
      ctx.issues.push({
        code: "custom",
        message: `Two blocks of a list share the id "${held.id}"`,
        input: held.id,
        path: [index, "id"],
      });
    }
    seen.add(held.id);
  });
});

/**
 * The blocks of a page: a list under the name of each part of the page
 * that holds one. Which parts a page has is its kind's to say, and a list
 * under a name the kind has no part for is kept and not drawn.
 */
export const regions = z.record(z.string().min(1), blocks).meta({
  description:
    "The blocks of a page, each list under the name of the part of the page it fills.",
  examples: [{ main: [{ id: "a1", type: "sermons", payload: { limit: 3 } }] }],
});
