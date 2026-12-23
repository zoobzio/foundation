import { z } from "zod";

import { regions } from "./block";

const ID = "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f";
const DATE = "2026-10-17T18:00:00.000Z";

/** The id of a page: a UUID that the database made. */
export const pageId = z.uuid().meta({
  description: "What names a page: a UUID the database made.",
  examples: [ID],
});

/** The path of one page, in a route: its id. */
export const pagePath = z.object({ id: pageId });

/**
 * The slug of a page: one step of its address, its own among the pages
 * beside it. It holds none of what an address reads as something else,
 * and is neither of the two names an address reads as "here" and "the page
 * above": what the database holds a slug to. A site that holds its slugs
 * to more checks before it writes.
 */
export const pageSlug = z
  .string()
  .min(1)
  .regex(/^[^/\\?#%]+$/, "A slug holds no /, \\, ?, # or %")
  .refine((slug) => slug !== "." && slug !== "..", {
    message: "A slug is neither . nor ..",
  })
  .meta({
    description:
      "One step of a page's address, its own among the pages beside it.",
    examples: ["about"],
  });

/** Whether a page is written still, or let onto the site. */
export const pageStatus = z.enum(["draft", "published"]).meta({
  description:
    "A draft is off the site, and so is every page under it. A published page is on the site when every page above it is published too.",
  examples: ["published"],
});

/** The kind of a page: the key of the variant it is made as. */
export const pageKind = z
  .string()
  .min(1)
  .meta({
    description:
      "The variant a page is made as, by the key the site has for it.",
    examples: ["stack"],
  });

/** The settings of a page's kind: a JSON object of the kind's own shape. */
export const pageConfig = z.record(z.string(), z.unknown()).meta({
  description:
    "The settings of the page's kind: a JSON object, held to no shape here.",
  examples: [{}],
});

/** What a page is known by and where it stands, whoever reads it. */
const placed = {
  id: pageId,
  parentId: pageId.nullable().meta({
    description: "The page it is under. Null for the root alone.",
  }),
  slug: z.string().meta({
    description: "One step of its address. Empty for the root alone.",
    examples: ["about"],
  }),
  position: z.int().min(0).meta({
    description: "Where it stands among the pages beside it, from zero.",
  }),
  path: z.string().meta({
    description: "Its address: the slugs from the root down to it.",
    examples: ["/about/staff"],
  }),
  title: z.string().meta({ examples: ["About us"] }),
  description: z.string().nullable().meta({
    description: "What the page is about, in a sentence. Null for none.",
  }),
  nav: z.boolean().meta({
    description: "Whether a menu of the site lists the page.",
  }),
};

/** What a page is made of: its kind, the kind's settings, and its blocks. */
const made = {
  kind: pageKind,
  config: pageConfig,
  regions,
};

/** What the admin reads of a page beside that. */
const kept = {
  status: pageStatus,
  revision: z.int().min(1).meta({
    description:
      "How many times what the page is made of was written: what a write names, to be made over what its caller read.",
  }),
  createdAt: z.iso.datetime().meta({ examples: [DATE] }),
  updatedAt: z.iso.datetime().meta({ examples: [DATE] }),
};

/**
 * A page of the site, whole: where it stands, what it is known by, and
 * what it is made of.
 */
export const page = z
  .object({ ...placed, ...made, ...kept })
  .meta({ description: "A page of the site, with what it is made of." });

/**
 * A page in the tree: what it is known by, and the pages under it, in
 * their order, each a node as it is. What a page is made of is left out:
 * a tree names its pages, and each is read whole on its own.
 */
const placedNode = z.object({ ...placed, kind: pageKind, ...kept });

/** A node of the tree, as its schema yields it. */
type PlacedNode = z.output<typeof placedNode> & { children: PlacedNode[] };

export const pageNode: z.ZodType<PlacedNode> = placedNode
  .extend({
    get children() {
      return z.array(pageNode).meta({
        description: "The pages under it, in their order.",
      });
    },
  })
  .meta({
    id: "PageNode",
    description: "A page in the tree of the site, with the pages under it.",
  });

/**
 * What an address says of the page that answers it: the value under the
 * name of each parameter the page's path holds, a step of the address
 * each. A page at `/people/:id` asked for at `/people/ada` has
 * `{ id: "ada" }`, and a page whose path holds no parameter has none.
 */
export const pageParams = z.record(z.string(), z.string()).meta({
  description:
    "The parameters read off the address, each under the name the page's path gives it. Empty for a page whose path holds none.",
  examples: [{ id: "ada" }],
});

/**
 * A page as the site draws it: one that is on the site, with what it is
 * made of, and neither its status nor its revision. Its `path` is the one
 * it is stored at, parameters and all, and `params` is what the address
 * it was asked for at says of them.
 */
export const publishedPage = z
  .object({
    ...placed,
    ...made,
    updatedAt: kept.updatedAt,
    params: pageParams,
  })
  .meta({ description: "A page that is on the site, as the site draws it." });

/**
 * A page that is on the site, in the tree: what a menu lists it by, and
 * the pages under it that are on the site too, in their order.
 */
const liveNode = z.object({ ...placed, updatedAt: kept.updatedAt });

/** A node of the site's tree, as its schema yields it. */
type LiveNode = z.output<typeof liveNode> & { children: LiveNode[] };

export const publishedNode: z.ZodType<LiveNode> = liveNode
  .extend({
    get children() {
      return z.array(publishedNode).meta({
        description: "The pages under it that are on the site, in their order.",
      });
    },
  })
  .meta({
    id: "PublishedNode",
    description:
      "A page that is on the site, in its tree, with the pages under it.",
  });

/**
 * What a request sends to make a page: the page it is made under, its
 * slug and its title, and what it is made of. A page is made a draft,
 * after the pages there already.
 */
export const pageDraft = z
  .object({
    parentId: pageId.meta({ description: "The page it is made under." }),
    slug: pageSlug,
    title: z.string().min(1),
    description: z.string().min(1).nullable().default(null),
    nav: z.boolean().default(true),
    kind: pageKind,
    config: pageConfig.default({}),
    regions: regions.default({}),
  })
  .meta({
    description:
      "A new page. Without a description it has none, a menu lists it unless told not to, and it holds no setting and no block unless given some.",
  });

/**
 * What a page is known by, as a write carries it: each member is written
 * as given. The slug of the root is empty, and stays so.
 */
export const pageBody = z
  .object({
    slug: z.union([pageSlug, z.literal("")]).meta({
      description:
        "One step of the page's address. Empty for the root, and for no other page.",
    }),
    title: z.string().min(1),
    description: z.string().min(1).nullable(),
    nav: z.boolean(),
  })
  .meta({
    description:
      "What a page is known by. Each member is written as given, and a null description clears it.",
  });

/**
 * What a page is made of, as a write carries it: the three written
 * together, whole. `revision` is the one its caller read, and a write
 * over a page that has been written since is refused; null writes over
 * whatever is held.
 */
export const pageContent = z
  .object({
    ...made,
    revision: z.int().min(1).nullable().default(null).meta({
      description:
        "The revision the caller read. Null, or left out, writes over whatever is held.",
    }),
  })
  .meta({ description: "What a page is made of, written whole." });

/**
 * Where a page is moved to: the page it is to be under, which may be the
 * one it is under already, and where it is to stand among the pages
 * there, after them all when no index is given.
 */
export const pageMove = z
  .object({
    parentId: pageId.meta({ description: "The page it is moved under." }),
    index: z.int().min(0).nullable().default(null).meta({
      description:
        "Where it is to stand among the pages there, from zero. Null, or left out, is after them all.",
    }),
  })
  .meta({ description: "A move of a page, with every page under it." });

/** The address of a page on the site, as a query names it. */
export const pageAddress = z.object({
  path: z
    .string()
    .startsWith("/")
    .meta({
      description:
        "The address of a page: `/` is the root. A slash at its end is not part of it.",
      examples: ["/about/staff"],
    }),
});
