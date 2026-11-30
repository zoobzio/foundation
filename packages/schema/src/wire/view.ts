import { z } from "zod";

/** The list a view is over, as a segment of a route. */
export const viewSurface = z
  .string()
  .min(1)
  .meta({
    description: "The list a view is of, by the name the site gives it.",
    examples: ["orders"],
  });

/** The id of a view: text its maker gives it, one in the user's surface. */
export const viewId = z
  .string()
  .min(1)
  .meta({
    description: "What names a view: text its maker gave it.",
    examples: ["0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f"],
  });

/** The path of the views of one list. */
export const viewsPath = z.object({ surface: viewSurface });

/** The path of one view. */
export const viewPath = z.object({ surface: viewSurface, id: viewId });

/**
 * A saved view of a list: an arrangement of it, under a name to come back
 * to. `payload` is the arrangement as the list reads it. `@zoobzio/views`
 * takes these as the records of its `load`.
 */
export const view = z
  .object({
    id: z.string(),
    name: z.string().meta({ examples: ["By total"] }),
    payload: z.unknown().meta({
      description:
        "The arrangement it holds, as it was stored. It was checked against the schema of its list when it was saved, and is not held to it here.",
    }),
    createdAt: z.iso.datetime().meta({
      description: "When it was first saved.",
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
    updatedAt: z.iso.datetime().meta({
      description: "When it was last saved.",
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
  })
  .meta({ description: "A saved view of a list, its caller's own." });

/** A caller's views of one list, in the order they were saved. */
export const views = z.array(view);

/** What a request sends to save a view. The payload is any JSON value. */
export const viewBody = z
  .object({
    name: z.string().min(1),
    payload: z.json(),
  })
  .meta({ description: "A save of a view: its name and its arrangement." });
