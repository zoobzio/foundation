import type { RoleBody } from "@zoobzio/schema/types";
import type { Resolver } from "open-apiary";
import type { Database } from "../types/database";
import type { RolesProvider } from "../types/roles";

import { toRoleArguments } from "@zoobzio/utils/dao";
import { toRole } from "@zoobzio/utils/dto";
import { NotFoundException, Provider } from "open-apiary";

import { DatabaseContract } from "../contracts/database";
import { RolesContract } from "../contracts/roles";
import { RoleNotFound } from "../exceptions/roles";

/**
 * The roles of a site, over the queries of its database. A singleton.
 */
export default class DatabaseRoles extends Provider implements RolesProvider {
  static readonly contract = RolesContract;

  /** The database of the API: the class the app put under its contract. */
  private readonly db: Database;

  constructor(ctx: Resolver) {
    super(ctx);
    this.db = ctx.resolve(DatabaseContract);
  }

  async list() {
    this.log.debug("roles.list");
    const rows = await this.db.users.roles.list();
    return rows.map(toRole);
  }

  async save(name: string, body: RoleBody) {
    this.log.debug("roles.save", { name });
    const row = await this.db.users.roles.save.one(
      toRoleArguments({ name }, body),
    );
    this.log.info("roles.saved", { name });
    return toRole(row);
  }

  async remove(name: string) {
    this.log.debug("roles.remove", { name });
    if ((await this.db.users.roles.delete({ name })) === 0) {
      throw new RoleNotFound({ name }, `no role named ${name}`);
    }
    this.log.info("roles.removed", { name });
  }

  async grant(name: string, scope: string) {
    this.log.debug("roles.grant", { name, scope });
    if ((await this.db.users.roles.grant.first({ name, scope })) === null) {
      throw new RoleNotFound({ name }, `no role named ${name}`);
    }
    this.log.info("roles.granted", { name, scope });
  }

  async revoke(name: string, scope: string) {
    this.log.debug("roles.revoke", { name, scope });
    if ((await this.db.users.roles.revoke({ name, scope })) === 0) {
      throw new NotFoundException(`the role ${name} does not grant ${scope}`);
    }
    this.log.info("roles.revoked", { name, scope });
  }
}
