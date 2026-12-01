import { apiary } from "open-apiary";
import { z } from "zod";

/**
 * No user has the id. The problem carries the id that the call named, so
 * a client tells it from a role that is not there, at an endpoint that
 * names both.
 */
export class UserNotFound extends apiary.exception("user_not_found", 404, {
  extensions: z.object({ id: z.string() }),
}) {}

/**
 * A user has the email already, in any case of its letters. A form marks
 * its email by the code. The problem does not carry the email: the request
 * has it.
 */
export class EmailTaken extends apiary.exception("email_taken", 409) {}
