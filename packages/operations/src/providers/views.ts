import type { ViewBody, ViewPath } from "@zoobzio/schema/types";
import type { Context } from "open-apiary";
import type { Database } from "../types/database";
import type { ViewsProvider } from "../types/views";

import { toViewArguments } from "@zoobzio/utils/dao";
import { toView } from "@zoobzio/utils/dto";
import {
  NotFoundException,
  Provider,
  UnauthorizedException,
} from "open-apiary";

import { DatabaseContract } from "../contracts/database";
import { ViewsContract } from "../contracts/views";

/**
 * The saved views of the caller, over the queries of the database. Per lifetime:
 * each call builds its own from its context, so it knows whose views it
 * reaches, and no method takes a user.
 */
export default class CallerViews
  extends Provider<Context>
  implements ViewsProvider
{
  static readonly contract = ViewsContract;
  static readonly perLifetime = true;

  private readonly user: string;
  private readonly db: Database;

  /** @throws UnauthorizedException when the call has no caller. */
  constructor(ctx: Context) {
    super(ctx);
    if (ctx.caller === undefined) {
      this.log.warn("views.anonymous");
      throw new UnauthorizedException({}, "a view is its caller's own");
    }
    this.user = ctx.caller.user;
    this.db = ctx.resolve(DatabaseContract);
  }

  async list(surface: string) {
    this.log.debug("views.list", { user: this.user, surface });
    const rows = await this.db.views.list({ user: this.user, surface });
    return rows.map(toView);
  }

  async save(path: ViewPath, body: ViewBody) {
    this.log.debug("views.save", { user: this.user, ...path });
    const row = await this.db.views.save.one(
      toViewArguments(this.user, path, body),
    );
    return toView(row);
  }

  async remove({ surface, id }: ViewPath) {
    this.log.debug("views.remove", { user: this.user, surface, id });
    if ((await this.db.views.delete({ user: this.user, surface, id })) === 0) {
      throw new NotFoundException(`no view ${id} of ${surface}`);
    }
  }
}
