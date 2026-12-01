import type {
  Identity,
  IdentityKey,
  User,
  UserBody,
  UserDraft,
  UserMeta,
} from "@zoobzio/schema/types";

/**
 * The users of a site: who they are, how each signs in, and the roles and
 * scopes each holds. A user comes back as the API answers with them, and
 * what is not there is an exception of the preset or of open-apiary, so an endpoint returns
 * what a method does and catches nothing.
 */
export interface UsersProvider {
  /** Every user, in the order they were made. */
  list(): Promise<User[]>;

  /**
   * Makes a user, invited by their email.
   *
   * @throws EmailTaken when a user has the email already.
   */
  create(draft: UserDraft): Promise<User>;

  /** @throws UserNotFound when no user has the id. */
  fetch(id: string): Promise<User>;

  /**
   * Writes the email, the name and the picture, each as given, null to
   * clear it.
   *
   * @throws UserNotFound when no user has the id.
   * @throws EmailTaken when another user has the email.
   */
  update(id: string, body: UserBody): Promise<User>;

  /** @throws UserNotFound when no user has the id. */
  remove(id: string): Promise<void>;

  /**
   * Replaces what the site keeps with a user, whole.
   *
   * @throws UserNotFound when no user has the id.
   */
  meta(id: string, meta: UserMeta): Promise<User>;

  /**
   * Shuts a user out, and keeps them.
   *
   * @throws UserNotFound when no user has the id.
   */
  disable(id: string): Promise<User>;

  /**
   * Lets a disabled user back in.
   *
   * @throws UserNotFound when no user has the id.
   */
  enable(id: string): Promise<User>;

  /** The ways a user signs in. Empty for an id no user has. */
  identities(id: string): Promise<Identity[]>;

  /** @throws NotFoundException when the identity is not this user's. */
  unlink(id: string, key: IdentityKey): Promise<void>;

  /**
   * Gives a user a role. One they hold already is left as it is.
   *
   * @throws UserNotFound when the site has no such user.
   * @throws RoleNotFound when the site has no such role.
   */
  assign(id: string, role: string): Promise<void>;

  /** @throws NotFoundException when the user does not hold the role. */
  unassign(id: string, role: string): Promise<void>;

  /**
   * Grants a user a scope of their own. One granted already is left as it
   * is.
   *
   * @throws UserNotFound when no user has the id.
   */
  grant(id: string, scope: string): Promise<void>;

  /**
   * Takes back a scope granted to a user alone.
   *
   * @throws NotFoundException when the user has no grant of it of their own.
   */
  revoke(id: string, scope: string): Promise<void>;
}
