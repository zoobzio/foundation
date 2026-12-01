import { apiary } from "open-apiary";
import { z } from "zod";

/** The site has no role of the name. The problem carries the name that the call named. */
export class RoleNotFound extends apiary.exception("role_not_found", 404, {
  extensions: z.object({ name: z.string() }),
}) {}
