import type {
  UserArguments,
  UserBody,
  UserDraft,
  UserDraftArguments,
  UserMeta,
  UserMetaArguments,
  UserPath,
} from "@zoobzio/schema/types";

/** Makes what `users.create` takes from a new user. */
export const toUserDraftArguments = (draft: UserDraft): UserDraftArguments => ({
  email: draft.email,
  name: draft.name,
  picture: draft.picture,
});

/**
 * Makes what `users.update` takes from the path of a user and what they
 * are to be known by. A member that is null clears its column.
 */
export const toUserArguments = (
  path: UserPath,
  body: UserBody,
): UserArguments => ({
  id: path.id,
  email: body.email,
  name: body.name,
  picture: body.picture,
});

/**
 * Makes what `users.meta` takes from the path of a user and what the site
 * keeps with them, whole.
 */
export const toUserMetaArguments = (
  path: UserPath,
  meta: UserMeta,
): UserMetaArguments => ({
  id: path.id,
  meta,
});
