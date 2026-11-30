import { z } from "zod";

/** The id of a user: a UUID that the database made. */
export const userId = z.uuid().meta({
  description: "What names a user: a UUID the database made.",
  examples: ["0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f"],
});

/** The path of one user. */
export const userPath = z.object({ id: userId });

/**
 * A user of the site, with the roles they hold and every scope they have:
 * those of their roles, and those granted to them alone.
 */
export const user = z
  .object({
    id: userId,
    email: z
      .string()
      .nullable()
      .meta({
        description:
          "Their address, as written. Null when a provider gave none.",
        examples: ["ada@example.com"],
      }),
    name: z
      .string()
      .nullable()
      .meta({ examples: ["Ada Lovelace"] }),
    picture: z
      .string()
      .nullable()
      .meta({
        description: "Where their picture is.",
        examples: ["https://example.com/ada.png"],
      }),
    meta: z.record(z.string(), z.unknown()).meta({
      description: "What the site keeps with them: a JSON object of its own.",
    }),
    disabledAt: z.iso
      .datetime()
      .nullable()
      .meta({
        description: "When they were shut out. Null while they are let in.",
        examples: ["2026-10-17T18:00:00.000Z"],
      }),
    createdAt: z.iso.datetime().meta({
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
    updatedAt: z.iso.datetime().meta({
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
    roles: z.array(z.string()).meta({
      description: "The roles they hold, by name.",
      examples: [["editor"]],
    }),
    scopes: z.array(z.string()).meta({
      description:
        "Every scope they have: those of their roles, and those granted to them alone.",
      examples: [["users:read"]],
    }),
  })
  .meta({ description: "A user of the site." });

/** The users of the site, in the order they were made. */
export const users = z.array(user);

/**
 * What a user is known by, as a write carries it. Each of the three is
 * written as given, and null clears it.
 */
export const userBody = z
  .object({
    email: z.email().nullable(),
    name: z.string().min(1).nullable(),
    picture: z.string().min(1).nullable(),
  })
  .meta({
    description:
      "What a user is known by. Each member is written as given, and null clears it.",
  });

/** What a request sends to make a user: a member left out is null. */
export const userDraft = z
  .object({
    email: z.email().nullable().default(null),
    name: z.string().min(1).nullable().default(null),
    picture: z.string().min(1).nullable().default(null),
  })
  .meta({ description: "A new user. A member left out is null." });

/** What the site keeps with a user: a JSON object of its own shape. */
export const userMeta = z.record(z.string(), z.unknown()).meta({
  description: "What the site keeps with a user, whole: a JSON object.",
});
