import type { Resolver } from "open-apiary";
import type { PublishedPagesProvider, PublishedQueries } from "../types/pages";

import { toPublishedPageArguments } from "@zoobzio/utils/dao";
import { toPublishedPage, toPublishedTree } from "@zoobzio/utils/dto";
import { NotFoundException, Provider } from "open-apiary";

import { DatabaseContract } from "../contracts/database";
import { PublishedPagesContract } from "../contracts/pages";

/**
 * The pages that are on the site, over the queries of its database. A
 * singleton. It reads through the database of the API, as the pages of
 * the admin do: an API whose visitors read by a role of their own puts a
 * class of its own under the contract, over the queries of that role.
 */
export default class DatabasePublishedPages
  extends Provider
  implements PublishedPagesProvider
{
  static readonly contract = PublishedPagesContract;

  private readonly queries: PublishedQueries;

  constructor(ctx: Resolver) {
    super(ctx);
    this.queries = ctx.resolve(DatabaseContract).pages.published;
  }

  async tree() {
    this.log.debug("pages.published.tree");
    const tree = toPublishedTree(await this.queries.tree());
    if (tree === null) {
      throw new NotFoundException(
        "the site shows no page: its home is a draft",
      );
    }
    return tree;
  }

  async resolve(path: string) {
    this.log.debug("pages.published.resolve", { path });
    const row = await this.queries.resolve.first(
      toPublishedPageArguments({ path }),
    );
    if (row === null) {
      throw new NotFoundException(`no page of the site at ${path}`);
    }
    return toPublishedPage(row);
  }
}
