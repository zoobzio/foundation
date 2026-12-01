import type { ViewArguments, ViewBody, ViewPath } from "@zoobzio/schema/types";

/**
 * Makes what `views.save` takes: whose view it is, by the id of the user,
 * the list it is of and its id, as the route has them, and its name and
 * payload.
 */
export const toViewArguments = (
  user: string,
  path: ViewPath,
  body: ViewBody,
): ViewArguments => ({
  user,
  surface: path.surface,
  id: path.id,
  name: body.name,
  payload: body.payload,
});
