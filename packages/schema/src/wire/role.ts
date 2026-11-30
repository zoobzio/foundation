import { z } from "zod";

import { userId } from "./user";

/** The name of a role, as a segment of a route. */
export const roleName = z
  .string()
  .min(1)
  .meta({
    description: "What names a role.",
    examples: ["editor"],
  });

/** The name of a scope, as a segment of a route. */
export const scopeName = z
  .string()
  .min(1)
  .meta({
    description: "What names a scope.",
    examples: ["users:read"],
  });

/** The path of one role. */
export const rolePath = z.object({ name: roleName });

/** The path of one scope that a role grants. */
export const roleScopePath = z.object({ name: roleName, scope: scopeName });

/** The path of one role that a user holds. */
export const userRolePath = z.object({ id: userId, role: roleName });

/** The path of one scope granted to a user alone. */
export const userScopePath = z.object({ id: userId, scope: scopeName });

/** A role of the site, with the scopes it grants. */
export const role = z
  .object({
    name: z.string().meta({ examples: ["editor"] }),
    description: z
      .string()
      .nullable()
      .meta({
        examples: ["Writes the pages of the site."],
      }),
    scopes: z.array(z.string()).meta({
      description: "The scopes it grants, to everyone who holds it.",
      examples: [["users:read"]],
    }),
  })
  .meta({ description: "A role of the site, with the scopes it grants." });

/** The roles of the site, by name. */
export const roles = z.array(role);

/** A role as it is written: its name and its description. */
export const roleRecord = role.omit({ scopes: true }).meta({
  description: "A role as it is written: its name and its description.",
});

/** What a request sends to write a role. */
export const roleBody = z
  .object({
    description: z.string().nullable().default(null),
  })
  .meta({ description: "What is written of a role. Left out, it is null." });
