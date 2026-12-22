// A registry for the tests: two renderers, and four adapters over them,
// declared as an app declares its own. `text` hands its payload back at
// once, `post` answers through a store the test fills, `banner` is a
// second adapter over the renderer `text` uses, and `author` reads a
// parameter of the context, which is declared as a layer declares its own.
import { z } from "zod";
import { defineAdapter } from "../src/util";
import type { Block, Registry } from "../src/types";

declare module "../src/types" {
  interface Renderers {
    prose: {
      props: { text: string };
      draw: {
        width: "narrow" | "wide";
        tone: { muted: boolean; tags: string[] };
      };
    };
    cards: {
      props: { items: { title: string }[] };
      draw: { columns: number };
    };
  }
  interface Adapters {
    text: typeof text;
    banner: typeof banner;
    post: typeof post;
    author: typeof author;
  }
  interface Context {
    params: Record<string, string>;
    query: Record<string, string>;
  }
}

export const text = defineAdapter({
  renderer: "prose",
  schema: z.object({ text: z.string() }),
  fetch: (payload) => ({ text: payload.text }),
  write: (payload, props) => ({ ...payload, ...props }),
});

export const banner = defineAdapter({
  renderer: "prose",
  schema: z.object({ text: z.string(), loud: z.boolean().default(false) }),
  draw: { width: "wide", tone: { muted: true, tags: ["a"] } },
  fetch: (payload) => ({
    text: payload.loud ? payload.text.toUpperCase() : payload.text,
  }),
});

/** What the `post` adapter reads from: the test's own API. */
export const api = {
  posts: (_limit: number): Promise<{ title: string }[]> => Promise.resolve([]),
};

export const post = defineAdapter({
  label: "Latest posts",
  description: "The newest posts, as cards",
  renderer: "cards",
  schema: z.object({ limit: z.number().int().positive() }),
  draw: { columns: 3 },
  fetch: async ({ limit }) => ({ items: await api.posts(limit) }),
});

export const author = defineAdapter({
  renderer: "prose",
  schema: z.object({ prefix: z.string().default("By") }),
  context: z.object({ params: z.object({ id: z.string() }) }),
  fetch: ({ prefix }, { params }) => ({ text: `${prefix} ${params.id}` }),
});

export const adapters: Registry = { text, banner, post, author };

export const intro: Block = {
  id: "intro",
  type: "text",
  payload: { text: "Hello" },
};
export const notice: Block = {
  id: "notice",
  type: "banner",
  payload: { text: "Sunday" },
  draw: { tone: { tags: ["b"] } },
};
export const latest: Block = {
  id: "latest",
  type: "post",
  payload: { limit: 2 },
};

export const byline: Block = {
  id: "byline",
  type: "author",
  payload: {},
};

export const fakeBlocks = (): Block[] => [
  structuredClone(intro),
  structuredClone(notice),
  structuredClone(latest),
];

/** A promise the test settles by hand. */
export const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (cause: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
};
