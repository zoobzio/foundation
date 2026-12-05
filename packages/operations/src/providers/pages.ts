import type {
  Page,
  PageBody,
  PageContent,
  PageDraft,
  PageMove,
  PageRow,
} from "@zoobzio/schema/types";
import type { Resolver } from "open-apiary";
import type { Database } from "../types/database";
import type { PagesProvider } from "../types/pages";

import {
  toPageArguments,
  toPageContentArguments,
  toPageDraftArguments,
  toPageMoveArguments,
} from "@zoobzio/utils/dao";
import { toPage, toPageTree } from "@zoobzio/utils/dto";
import { QueryError } from "bezoar";
import { BadRequestException, NotFoundException, Provider } from "open-apiary";

import { DatabaseContract } from "../contracts/database";
import { PagesContract } from "../contracts/pages";
import {
  PageHeld,
  PageNotFound,
  PageRoot,
  PageStale,
  PageWithin,
  PathTaken,
} from "../exceptions/pages";

/** The constraint a slug another page has is refused by. */
const PATH_TAKEN = "pages_path_taken";

/** The constraint that keeps the root, and the root alone, without a slug. */
const SLUG_ROOT = "pages_slug_root";

/** The constraint that refused a write, when one did. */
const refusedBy = (error: unknown): string | undefined =>
  error instanceof QueryError ? error.constraint : undefined;

/**
 * The pages of a site, over the queries of its database. A singleton.
 */
export default class DatabasePages extends Provider implements PagesProvider {
  static readonly contract = PagesContract;

  /** The database of the API: the class the app put under its contract. */
  private readonly db: Database;

  constructor(ctx: Resolver) {
    super(ctx);
    this.db = ctx.resolve(DatabaseContract);
  }

  /** The page of a row, or the exception of one that is not there. */
  private found(id: string, row: PageRow | null): Page {
    if (row === null) {
      throw new PageNotFound({ id }, `no page with id ${id}`);
    }
    return toPage(row);
  }

  async tree() {
    this.log.debug("pages.tree");
    const tree = toPageTree(await this.db.pages.tree());
    if (tree === null) {
      // The migration of the preset makes the root, and nothing removes it.
      throw new NotFoundException("the site has no root page");
    }
    return tree;
  }

  async create(draft: PageDraft) {
    this.log.debug("pages.create", { parent: draft.parentId });
    try {
      const row = await this.db.pages.create.first(toPageDraftArguments(draft));
      const page = this.found(draft.parentId, row);
      this.log.info("pages.created", { id: page.id });
      return page;
    } catch (error) {
      if (refusedBy(error) === PATH_TAKEN) {
        throw new PathTaken(`a page there has the slug ${draft.slug} already`);
      }
      throw error;
    }
  }

  async fetch(id: string) {
    this.log.debug("pages.fetch", { id });
    return this.found(id, await this.db.pages.fetch.first({ id }));
  }

  async update(id: string, body: PageBody) {
    this.log.debug("pages.update", { id });
    try {
      const page = this.found(
        id,
        await this.db.pages.update.first(toPageArguments({ id }, body)),
      );
      this.log.info("pages.updated", { id });
      return page;
    } catch (error) {
      const constraint = refusedBy(error);
      if (constraint === PATH_TAKEN) {
        throw new PathTaken(
          `a page beside it has the slug ${body.slug} already`,
        );
      }
      if (constraint === SLUG_ROOT) {
        // The one constraint refuses both: an empty slug is the root's
        // alone, so one that is given is a page's that is not the root.
        if (body.slug === "") {
          throw new BadRequestException(
            "an empty slug is the root's, and no other page's",
          );
        }
        throw new PageRoot("the root has no slug, and is given none");
      }
      throw error;
    }
  }

  async write(id: string, content: PageContent) {
    this.log.debug("pages.write", { id, revision: content.revision });
    const row = await this.db.pages.write.first(
      toPageContentArguments({ id }, content),
    );
    if (row === null) {
      // Nothing was written: the page is gone, or it has moved on.
      const held = this.found(id, await this.db.pages.fetch.first({ id }));
      throw new PageStale(
        { revision: held.revision },
        `the page ${id} is at revision ${held.revision}, written since revision ${content.revision}`,
      );
    }
    this.log.info("pages.written", { id, revision: row.revision });
    return toPage(row);
  }

  async publish(id: string) {
    this.log.debug("pages.publish", { id });
    const page = this.found(id, await this.db.pages.publish.first({ id }));
    this.log.info("pages.published", { id });
    return page;
  }

  async unpublish(id: string) {
    this.log.debug("pages.unpublish", { id });
    const page = this.found(id, await this.db.pages.unpublish.first({ id }));
    this.log.info("pages.unpublished", { id });
    return page;
  }

  async move(id: string, move: PageMove) {
    this.log.debug("pages.move", { id, parent: move.parentId });
    let said;
    try {
      said = await this.db.pages.move.first(toPageMoveArguments({ id }, move));
    } catch (error) {
      if (refusedBy(error) === PATH_TAKEN) {
        throw new PathTaken("a page there has the slug of the page already");
      }
      throw error;
    }
    if (!said?.found) {
      throw new PageNotFound({ id }, `no page with id ${id}`);
    }
    if (said.root) {
      throw new PageRoot("the root is not moved");
    }
    if (!said.parent_found) {
      throw new PageNotFound(
        { id: move.parentId },
        `no page with id ${move.parentId}`,
      );
    }
    if (said.within) {
      throw new PageWithin("a page is not moved under itself");
    }
    this.log.info("pages.moved", { id, parent: move.parentId });
    return this.found(id, await this.db.pages.fetch.first({ id }));
  }

  async remove(id: string) {
    this.log.debug("pages.remove", { id });
    const said = await this.db.pages.delete.first({ id });
    if (!said?.found) {
      throw new PageNotFound({ id }, `no page with id ${id}`);
    }
    if (said.root) {
      throw new PageRoot("the root is not removed");
    }
    if (said.held > 0) {
      throw new PageHeld(
        { held: said.held },
        `the page ${id} holds ${said.held} others`,
      );
    }
    this.log.info("pages.removed", { id });
  }
}
