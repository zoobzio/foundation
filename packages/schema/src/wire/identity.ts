import { z } from "zod";

/** A way a user signs in: the subject a provider knows them by. */
export const identity = z
  .object({
    issuer: z.string().meta({
      description: "The provider that knows them.",
      examples: ["https://accounts.example.com"],
    }),
    subject: z.string().meta({
      description: "What the provider knows them by.",
      examples: ["1184920443"],
    }),
    meta: z.record(z.string(), z.unknown()).meta({
      description: "What the provider said of them when they last signed in.",
    }),
    signedInAt: z.iso
      .datetime()
      .nullable()
      .meta({
        description: "When they last signed in with it. Null before the first.",
        examples: ["2026-10-17T18:00:00.000Z"],
      }),
    createdAt: z.iso.datetime().meta({
      description: "When it was linked.",
      examples: ["2026-10-17T18:00:00.000Z"],
    }),
  })
  .meta({ description: "A way a user signs in." });

/** The ways a user signs in, in the order they were linked. */
export const identities = z.array(identity);

/** The key of an identity: a subject is one user only within its issuer. */
export const identityKey = z.object({
  issuer: z.string().min(1),
  subject: z.string().min(1),
});
