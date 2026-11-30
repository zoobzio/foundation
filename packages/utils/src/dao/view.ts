import type { ViewArguments, ViewBody, ViewPath } from "@zoobzio/schema/types";

/**
 * Makes what `views.save` takes: whose view it is, by the id of the user,
 * the list it is of and its id, as the route has them, and its name and
 * payload. `payload` is the one to store: the body's own, or what the
 * schema of the list made of it.
 */
export const toViewArguments = (
  user: string,
  path: ViewPath,
  body: ViewBody,
  payload: unknown = body.payload,
): ViewArguments => ({
  user,
  surface: path.surface,
  id: path.id,
  name: body.name,
  payload,
});
