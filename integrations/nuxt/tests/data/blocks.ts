// A registry for the tests, declared as an app declares its own: an
// adapter over each of the renderers the layer wraps. Each hands back
// what its payload holds, but `sermons`, which answers through a store
// the test fills, and `profile`, which reads a parameter of the route.
import type { Block, Registry } from "@zoobzio/blocks";
import type { Root } from "hast";

import { defineAdapter } from "@zoobzio/blocks";
import { z } from "zod";

declare module "@zoobzio/blocks" {
  interface Adapters {
    article: typeof article;
    welcome: typeof welcome;
    sermons: typeof sermons;
    week: typeof week;
    profile: typeof profile;
  }
}

/** Text as a tree of one element: a paragraph, unless another is named. */
const paragraph = (text: string, tagName = "p"): Root => ({
  type: "root",
  children: [
    {
      type: "element",
      tagName,
      properties: {},
      children: [{ type: "text", value: text }],
    },
  ],
});

export const article = defineAdapter({
  renderer: "prose",
  schema: z.object({ text: z.string() }),
  fetch: ({ text }) => ({ tree: paragraph(text) }),
});

export const welcome = defineAdapter({
  renderer: "hero",
  schema: z.object({ tagline: z.string() }),
  fetch: ({ tagline }) => ({
    body: paragraph(tagline, "h1"),
    actions: [{ label: "Visit", to: "/visit" }],
  }),
});

/** What the `sermons` adapter reads from: the test's own API. */
export const api = {
  sermons: (_limit: number): Promise<{ slug: string; title: string }[]> =>
    Promise.resolve([]),
};

export const sermons = defineAdapter({
  renderer: "cards",
  schema: z.object({ limit: z.number() }),
  fetch: async ({ limit }) => ({
    items: (await api.sermons(limit)).map((sermon) => ({
      key: sermon.slug,
      title: sermon.title,
      body: paragraph(sermon.title),
      link: { to: `/sermons/${sermon.slug}` },
    })),
    action: { label: "All sermons", to: "/sermons" },
  }),
});

export const week = defineAdapter({
  renderer: "list",
  schema: z.object({}),
  fetch: () => ({
    items: [
      {
        title: "Prayer",
        body: paragraph("An hour of prayer."),
        link: { to: "/events/prayer" },
      },
    ],
    action: { label: "All events", to: "/events" },
  }),
});

export const profile = defineAdapter({
  renderer: "prose",
  schema: z.object({}),
  context: z.object({ params: z.object({ id: z.string() }) }),
  fetch: (_payload, { params }) => ({
    tree: paragraph(`Profile ${params.id}`),
  }),
});

export const adapters: Registry = { article, welcome, sermons, week, profile };

export const fakeBlocks = (): Block[] => [
  { id: "hero", type: "welcome", payload: { tagline: "Welcome home" } },
  { id: "body", type: "article", payload: { text: "Grace and peace." } },
  { id: "recent", type: "sermons", payload: { limit: 2 } },
  { id: "week", type: "week", payload: {} },
];
