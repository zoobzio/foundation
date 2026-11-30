import { ApiaryError } from "open-apiary";

// The makers of the errors of the presets. Each answers with the `problem`
// of `@zoobzio/schema/wire`: a code to branch on, and a sentence.

/** Makes the error of a thing that is not there: a 404. */
export const missing = (message: string): ApiaryError =>
  new ApiaryError(404, message, { error: "not_found", message });

/** Makes the error of a write that what is there refuses: a 409. */
export const conflict = (message: string): ApiaryError =>
  new ApiaryError(409, message, { error: "conflict", message });

/** Makes the error of a body that its schema refuses: a 400. */
export const invalid = (message: string): ApiaryError =>
  new ApiaryError(400, message, { error: "invalid", message });

/** Makes the error of a call by no one: a 401. */
export const anonymous = (message: string): ApiaryError =>
  new ApiaryError(401, message, { error: "unauthenticated", message });
