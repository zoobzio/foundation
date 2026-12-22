// A registry for the tests, declared as an app declares its own: one
// adapter over each renderer the package ships, and `quote` over a
// renderer of the test's own. `sermons` answers through a store the test
// fills; `profile` reads a parameter of the context, declared as a layer
// declares its own; the rest hand back what their payload holds.
import type { Block, Registry } from "@zoobzio/blocks";
import type { Root } from "hast";

import { defineAdapter } from "@zoobzio/blocks";
import { z } from "zod";

declare module "@zoobzio/blocks" {
  interface Renderers {
    quote: { props: { text: string }; draw: { align: "start" | "center" } };
  }
  interface Adapters {
    article: typeof article;
    welcome: typeof welcome;
    sermons: typeof sermons;
    week: typeof week;
    video: typeof video;
    quote: typeof quote;
    profile: typeof profile;
  }
  interface Context {
    params: Record<string, string>;
  }
}

export const tree: Root = {
  type: "root",
  children: [
    {
      type: "element",
      tagName: "p",
      properties: {},
      children: [{ type: "text", value: "Grace and peace." }],
    },
  ],
};

const element = (
  tagName: string,
  value: string,
  id?: string,
): Root["children"][number] => ({
  type: "element",
  tagName,
  properties: id ? { id } : {},
  children: [{ type: "text", value }],
});

/**
 * A tree with headings: three a table of contents lists, one too deep for
 * it, and one with no id to link to.
 */
export const headed: Root = {
  type: "root",
  children: [
    element("h1", "Who we are", "who-we-are"),
    element("p", "Grace and peace."),
    element("h2", "Our story", "our-story"),
    element("h2", "Unnamed"),
    element("h3", "The early years", "the-early-years"),
    element("h4", "A footnote", "a-footnote"),
  ],
};

export const article = defineAdapter({
  renderer: "prose",
  schema: z.object({ text: z.string() }),
  draw: { width: "narrow" },
  fetch: ({ text }): { tree: Root } => ({
    tree: {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [{ type: "text", value: text }],
        },
      ],
    },
  }),
});

export const welcome = defineAdapter({
  renderer: "hero",
  schema: z.object({ tagline: z.string() }),
  fetch: ({ tagline }) => ({
    body: { type: "root" as const, children: [element("h1", tagline)] },
    actions: [{ label: "Visit", to: "/visit" }],
    media: { src: "/hero.jpg", alt: "The church" },
  }),
});

/** What the `sermons` adapter reads from: the test's own API. */
export const api = {
  sermons: (_limit: number): Promise<{ slug: string; title: string }[]> =>
    Promise.resolve([]),
};

export const sermons = defineAdapter({
  label: "Sermon cards",
  description: "The latest sermons, as cards",
  renderer: "cards",
  schema: z.object({ limit: z.number() }),
  draw: { columns: "3" },
  fetch: async ({ limit }) => ({
    heading: "Recent sermons",
    items: (await api.sermons(limit)).map((sermon) => ({
      key: sermon.slug,
      title: sermon.title,
      link: { to: `/sermons/${sermon.slug}` },
    })),
  }),
});

export const week = defineAdapter({
  renderer: "list",
  schema: z.object({}),
  fetch: () => ({
    items: [{ title: "Prayer", time: "2026-10-04T18:00:00Z" }],
  }),
});

export const video = defineAdapter({
  renderer: "embed",
  schema: z.object({ id: z.string() }),
  fetch: ({ id }) => ({
    src: `https://www.youtube.com/embed/${id}`,
    title: "Recording",
  }),
});

export const quote = defineAdapter({
  renderer: "quote",
  schema: z.object({ text: z.string() }),
  fetch: ({ text }) => ({ text }),
});

export const profile = defineAdapter({
  renderer: "prose",
  schema: z.object({}),
  context: z.object({ params: z.object({ id: z.string() }) }),
  fetch: (_payload, { params }): { tree: Root } => ({
    tree: { type: "root", children: [element("p", `Profile ${params.id}`)] },
  }),
});

export const adapters: Registry = {
  article,
  welcome,
  sermons,
  week,
  video,
  quote,
  profile,
};

export const fakeBlocks = (): Block[] => [
  { id: "hero", type: "welcome", payload: { tagline: "Welcome home" } },
  { id: "body", type: "article", payload: { text: "Grace and peace." } },
  { id: "recent", type: "sermons", payload: { limit: 2 } },
];
