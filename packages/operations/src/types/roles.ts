import type { Role, RoleBody } from "@zoobzio/schema/types";

/**
 * The roles of a site, each with the scopes it grants. A role comes back
 * as the API answers with it, and what is not there is an exception of
 * open-apiary.
 */
export interface RolesProvider {
  /** The roles of the site, by name. */
  list(): Promise<Role[]>;

  /** Writes a role under a name: a new one, or the description of one there is. */
  save(name: string, body: RoleBody): Promise<Role>;

  /** @throws RoleNotFound when the site has no such role. */
  remove(name: string): Promise<void>;

  /**
   * Has a role grant a scope. One it grants already is left as it is.
   *
   * @throws RoleNotFound when the site has no such role.
   */
  grant(name: string, scope: string): Promise<void>;

  /** @throws NotFoundException when the role does not grant the scope. */
  revoke(name: string, scope: string): Promise<void>;
}
