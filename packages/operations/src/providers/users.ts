import type {
  IdentityKey,
  User,
  UserBody,
  UserDraft,
  UserMeta,
  UserRow,
} from "@zoobzio/schema/types";
import type { Resolver } from "open-apiary";
import type { Database } from "../types/database";
import type { UsersProvider } from "../types/users";

import {
  toUserArguments,
  toUserDraftArguments,
  toUserMetaArguments,
} from "@zoobzio/utils/dao";
import { toIdentity, toUser } from "@zoobzio/utils/dto";
import { QueryError } from "bezoar";
import { NotFoundException, Provider } from "open-apiary";

import { DatabaseContract } from "../contracts/database";
import { UsersContract } from "../contracts/users";
import { RoleNotFound } from "../exceptions/roles";
import { EmailTaken, UserNotFound } from "../exceptions/users";

/**
 * The users of a site, over the queries of its database. A singleton.
 */
export default class DatabaseUsers extends Provider implements UsersProvider {
  static readonly contract = UsersContract;

  /** The database of the API: the class the app put under its contract. */
  private readonly db: Database;

  constructor(ctx: Resolver) {
    super(ctx);
    this.db = ctx.resolve(DatabaseContract);
  }

  /** The user of a row, or the exception of one that is not there. */
  private found(id: string, row: UserRow | null): User {
    if (row === null) {
      throw new UserNotFound({ id }, `no user with id ${id}`);
    }
    return toUser(row);
  }

  async list() {
    this.log.debug("users.list");
    const rows = await this.db.users.list();
    return rows.map(toUser);
  }

  async create(draft: UserDraft) {
    this.log.debug("users.create");
    const row = await this.db.users.create.first(toUserDraftArguments(draft));
    if (row === null) {
      throw new EmailTaken(`a user has the email ${draft.email} already`);
    }
    this.log.info("users.created", { id: row.id });
    return toUser(row);
  }

  async fetch(id: string) {
    this.log.debug("users.fetch", { id });
    return this.found(id, await this.db.users.fetch.first({ id }));
  }

  async update(id: string, body: UserBody) {
    this.log.debug("users.update", { id });
    try {
      const user = this.found(
        id,
        await this.db.users.update.first(toUserArguments({ id }, body)),
      );
      this.log.info("users.updated", { id });
      return user;
    } catch (error) {
      if (error instanceof QueryError && error.constraint === "users_email") {
        throw new EmailTaken(`a user has the email ${body.email} already`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    this.log.debug("users.remove", { id });
    if ((await this.db.users.delete({ id })) === 0) {
      throw new UserNotFound({ id }, `no user with id ${id}`);
    }
    this.log.info("users.removed", { id });
  }

  async meta(id: string, meta: UserMeta) {
    this.log.debug("users.meta", { id });
    const user = this.found(
      id,
      await this.db.users.meta.first(toUserMetaArguments({ id }, meta)),
    );
    this.log.info("users.meta.replaced", { id });
    return user;
  }

  async disable(id: string) {
    this.log.debug("users.disable", { id });
    const user = this.found(id, await this.db.users.disable.first({ id }));
    this.log.info("users.disabled", { id });
    return user;
  }

  async enable(id: string) {
    this.log.debug("users.enable", { id });
    const user = this.found(id, await this.db.users.enable.first({ id }));
    this.log.info("users.enabled", { id });
    return user;
  }

  async identities(id: string) {
    this.log.debug("users.identities", { id });
    const rows = await this.db.identities.list({ id });
    return rows.map(toIdentity);
  }

  async unlink(id: string, { issuer, subject }: IdentityKey) {
    this.log.debug("users.unlink", { id, issuer });
    if ((await this.db.identities.unlink({ id, issuer, subject })) === 0) {
      throw new NotFoundException(
        `the user ${id} has no identity ${subject} of ${issuer}`,
      );
    }
    this.log.info("users.unlinked", { id, issuer });
  }

  async assign(id: string, role: string) {
    this.log.debug("users.assign", { id, role });
    const found = await this.db.users.assign.first({ id, role });
    if (!found?.user_found) {
      throw new UserNotFound({ id }, `no user with id ${id}`);
    }
    if (!found.role_found) {
      throw new RoleNotFound({ name: role }, `no role named ${role}`);
    }
    this.log.info("users.assigned", { id, role });
  }

  async unassign(id: string, role: string) {
    this.log.debug("users.unassign", { id, role });
    if ((await this.db.users.unassign({ id, role })) === 0) {
      throw new NotFoundException(
        `the user ${id} does not hold the role ${role}`,
      );
    }
    this.log.info("users.unassigned", { id, role });
  }

  async grant(id: string, scope: string) {
    this.log.debug("users.grant", { id, scope });
    if ((await this.db.users.grant.first({ id, scope })) === null) {
      throw new UserNotFound({ id }, `no user with id ${id}`);
    }
    this.log.info("users.granted", { id, scope });
  }

  async revoke(id: string, scope: string) {
    this.log.debug("users.revoke", { id, scope });
    if ((await this.db.users.revoke({ id, scope })) === 0) {
      throw new NotFoundException(
        `the user ${id} has no grant of ${scope} of their own`,
      );
    }
    this.log.info("users.revoked", { id, scope });
  }
}
