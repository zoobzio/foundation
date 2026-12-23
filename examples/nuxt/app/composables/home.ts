// The page of blocks of the example: a list of block configs, as a
// database would hold them, over a fake backend, an array of sermons in
// memory. Each adapter is one `type` of block: it reads the block's
// payload as a query, asks the backend, and answers with what the
// renderer it is tied to draws.
import type { Block } from "@zoobzio/blocks";
import type { Root } from "hast";

import { defineAdapter } from "@zoobzio/blocks";
import { FORM_FIELD_REGISTRY } from "@zoobzio/form";
import { createBlocks } from "@zoobzio/nuxt/factories/blocks";
import {
  defineBrowserBlock,
  defineCalendarBlock,
  defineExplorerBlock,
  defineGalleryBlock,
  defineTableBlock,
  defineTimelineBlock,
} from "@zoobzio/nuxt/utils/datasets";
import { createError } from "#imports";
import { fromHtml } from "hast-util-from-html";
import { toHtml } from "hast-util-to-html";
import { z } from "zod";

// The adapters of the app, by the `type` a block names one with: every
// block, payload, and draw of the page is typed by them.
declare module "@zoobzio/blocks" {
  interface Adapters {
    welcome: typeof welcome;
    article: typeof article;
    sermons: typeof sermons;
    week: typeof week;
    recording: typeof recording;
    watching: typeof watching;
    calendar: typeof calendar;
    youth: typeof youth;
    news: typeof news;
    notices: typeof notices;
    archive: typeof archive;
    psalms: typeof psalms;
    featured: typeof featured;
    files: typeof files;
    library: typeof library;
    happenings: typeof happenings;
  }
}

/** A sermon, as the backend serves one. */
type Sermon = {
  slug: string;
  title: string;
  speaker: string;
  summary: string;
  video: string;
  date: string;
};

const DAY = 86_400_000;

/** A day a number of days from today, as `YYYY-MM-DD`. */
const day = (offset: number): string =>
  new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);

const SERMONS: Sermon[] = [
  ["faith-and-works", "Faith & Works", "James 2, and what faith does."],
  [
    "the-good-shepherd",
    "The Good Shepherd",
    "John 10, and whose voice we know.",
  ],
  ["salt-and-light", "Salt & Light", "Matthew 5, and a city on a hill."],
  ["the-prodigal", "The Prodigal", "Luke 15, and the father who runs."],
  ["a-living-hope", "A Living Hope", "1 Peter 1, and what is kept for us."],
  ["be-still", "Be Still", "Psalm 46, and a very present help."],
].map(([slug = "", title = "", summary = ""], index) => ({
  slug,
  title,
  speaker: index % 2 ? "Grace Hopper" : "Ada Lovelace",
  summary,
  video: "aqz-KE-bpKQ",
  date: day(-7 * index - 2),
}));

const EVENTS = [
  {
    slug: "prayer",
    title: "Prayer",
    where: "Sanctuary",
    at: `${day(1)}T18:00:00Z`,
  },
  {
    slug: "youth",
    title: "Youth night",
    where: "Hall",
    at: `${day(3)}T19:00:00Z`,
  },
  {
    slug: "worship",
    title: "Sunday worship",
    where: "Sanctuary",
    at: `${day(5)}T10:00:00Z`,
  },
];

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The backend's read: the latest sermons, as many as asked for. */
const latest = async (limit: number): Promise<Sermon[]> => {
  await pause(300);
  return structuredClone(SERMONS.slice(0, limit));
};

/**
 * Lines of text as rich text, the tree a prose block draws: a paragraph
 * to a line, and a heading to a line that starts with `# `, under an id
 * made of its words, which is what the block's table of contents links
 * to.
 */
const paragraphs = (texts: string[]): Root => ({
  type: "root",
  children: texts.map((line) => {
    const heading = line.startsWith("# ");
    const value = heading ? line.slice(2).trim() : line;
    const id = value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return {
      type: "element",
      tagName: heading ? "h2" : "p",
      properties: heading ? { id } : {},
      children: [{ type: "text", value }],
    };
  }),
});

/**
 * Rich text as it is stored, HTML, as the tree a block draws. A tree is
 * kept with what was fetched, so it carries no positions of the parse.
 */
const rich = (html: string): Root => {
  const tree = fromHtml(html, { fragment: true });
  const strip = (node: Root | Root["children"][number]): void => {
    delete node.position;
    if (node.type === "root") delete node.data;
    if ("children" in node) node.children.forEach(strip);
  };
  strip(tree);
  return tree;
};

/**
 * A hero written in the builder, a section to a member: its words as
 * rich text, which its form writes with the editor, a picture, and a
 * call to action. The fetch hands each to the section that draws it. What
 * the words are, a heading, a line under it, a word set apart, is the
 * writer's.
 */
const welcome = defineAdapter({
  label: "Welcome",
  description: "Words, a picture, and a call to action",
  renderer: "hero",
  schema: z.object({
    body: z.string().register(FORM_FIELD_REGISTRY, { control: "richtext" }),
    image: z.object({ src: z.string(), alt: z.string() }).optional(),
    action: z.object({ label: z.string(), to: z.string() }).optional(),
  }),
  fetch: ({ body, image, action }) => ({
    body: rich(body),
    // A group of the form left empty is no picture, and no action.
    media: image?.src ? image : undefined,
    actions: action?.label && action.to ? [action] : [],
  }),
  // The other way, so the block is edited where it is drawn: the words
  // as they were written are stored as the HTML they are, and a picture
  // that was named is the block's own. The call to action is the form's.
  write: (payload, props) => ({
    ...payload,
    ...(props.body && { body: toHtml(props.body) }),
    ...("media" in props && { image: props.media }),
  }),
});

/** Words written in the builder, a paragraph or a `# ` heading to a line. */
const article = defineAdapter({
  label: "Article",
  description: "Words, a paragraph to a line, a heading after “# ”",
  renderer: "prose",
  schema: z.object({ text: z.string() }),
  draw: { width: "narrow" },
  fetch: ({ text }) => ({
    tree: paragraphs(text.split("\n").filter((line) => line.trim())),
  }),
});

/**
 * The latest sermons as cards: the payload says how many, the fetch asks
 * the backend, and each sermon is laid onto a card's regions.
 */
const sermons = defineAdapter({
  label: "Sermon cards",
  description: "The latest sermons, as cards",
  renderer: "cards",
  schema: z.object({ limit: z.number().int().min(1).max(6) }),
  draw: { columns: "3" },
  fetch: async ({ limit }) => ({
    heading: "Recent sermons",
    items: (await latest(limit)).map((sermon) => ({
      key: sermon.slug,
      eyebrow: sermon.date,
      title: sermon.title,
      subtitle: sermon.speaker,
      body: sermon.summary,
      // A page of the site, stored once at `/sermons/:slug`.
      link: { to: `/site/sermons/${sermon.slug}` },
    })),
    action: { label: "All sermons", to: "/blocks" },
  }),
});

/** What is on this week, as a list: a second renderer over the same idea. */
const week = defineAdapter({
  label: "This week",
  description: "What is on this week, as a list",
  renderer: "list",
  schema: z.object({}),
  draw: { time: { date: "medium", time: "short" } },
  fetch: async () => {
    await pause(150);
    return {
      heading: "This week",
      items: EVENTS.map((event) => ({
        key: event.slug,
        time: event.at,
        title: event.title,
        subtitle: event.where,
      })),
    };
  },
});

/** A sermon's recording, by the sermon's slug. */
const recording = defineAdapter({
  label: "Recording",
  description: "A sermon's recording, by its slug",
  renderer: "embed",
  schema: z.object({ slug: z.string() }),
  fetch: async ({ slug }) => {
    const sermon = (await latest(SERMONS.length)).find(
      (held) => held.slug === slug,
    );
    if (!sermon) throw new Error(`No sermon "${slug}"`);
    return {
      src: `https://www.youtube-nocookie.com/embed/${sermon.video}`,
      title: sermon.title,
    };
  },
});

/**
 * The recording of the sermon the address names: its payload holds
 * nothing, and the slug is read off the context the block is fetched in.
 * So one stored page draws every sermon, and a block of it drawn where
 * the address names none fails at its `context`. An address that names a
 * sermon there is none of is a 404: the Nuxt error the fetch throws ends
 * the page.
 */
const watching = defineAdapter({
  label: "Recording at this address",
  description: "The recording of the sermon the address names",
  renderer: "embed",
  schema: z.object({}),
  context: z.object({ params: z.object({ slug: z.string() }) }),
  fetch: async (_payload, { params }) => {
    const sermon = (await latest(SERMONS.length)).find(
      (held) => held.slug === params.slug,
    );
    if (!sermon) {
      throw createError({
        statusCode: 404,
        statusText: "Not Found",
        message: `No sermon "${params.slug}"`,
      });
    }
    return {
      src: `https://www.youtube-nocookie.com/embed/${sermon.video}`,
      title: sermon.title,
    };
  },
});

/**
 * A calendar over one of the app's datasets, by the dataset's name. The
 * block holds the name alone: the entries were built into a file as the
 * app was, and the calendar reads them in the visitor's browser.
 */
const calendar = defineCalendarBlock({
  label: "Calendar",
  description: "A calendar over a dataset the app was built with",
});

/** The same dataset, as a second type of block: its search starts narrowed. */
const youth = defineCalendarBlock({
  label: "Youth calendar",
  description: "The youth group's events, as an agenda",
  draw: { view: "agenda" },
  clauses: [{ kind: "filter", key: "group", op: "is", value: "Youth" }],
});

/**
 * A timeline over one of the app's datasets, by the dataset's name: the
 * news, the latest first, read a batch at a time in the visitor's
 * browser.
 */
const news = defineTimelineBlock({
  label: "News",
  description: "A timeline over a dataset the app was built with",
  draw: { limit: 8, search: { mode: "text" } },
});

/**
 * The calendar's own dataset, as a timeline: a series is read by both, so
 * the events are listed here off the file the calendar reads, each once,
 * where it first starts.
 */
const happenings = defineTimelineBlock({
  label: "Happenings",
  description: "The events of the calendar, as a list",
  draw: { group: "month" },
});

/** The same dataset, as a second type of block: the notices, by month. */
const notices = defineTimelineBlock({
  label: "Notices",
  description: "The notices of the news, a month to a group",
  draw: { group: "month", search: { show: false } },
  clauses: [{ kind: "filter", key: "topic", op: "is", value: "Notice" }],
});

/**
 * A table over one of the app's datasets, by the dataset's name: the
 * sermon archive, searched, sorted, and paged in the visitor's browser.
 */
const archive = defineTableBlock({
  label: "Archive",
  description: "A table over a dataset the app was built with",
});

/** The same dataset, as a second type of block: one series, a short page. */
const psalms = defineTableBlock({
  label: "The Psalms",
  description: "The sermons of one series, five to a page",
  draw: { pageSize: 5, search: { show: false } },
  clauses: [{ kind: "filter", key: "series", value: "The Psalms" }],
});

/**
 * A gallery over the dataset the archive reads: the same sermons as
 * cards, the first of whatever order a visitor sorts them in leading the
 * rest, and a page added to the ones held at a time. What stands where
 * on a card is named here, by the properties of a sermon.
 */
const featured = defineGalleryBlock({
  label: "Sermon gallery",
  description: "The sermons as cards, the first of them leading",
  card: {
    eyebrow: "given",
    title: "title",
    subtitle: "speaker",
    footer: "series",
  },
  // One to lead, and two rows of three under it.
  draw: { pageSize: 7, columns: "3" },
});

/**
 * An explorer over one of the app's datasets, by the dataset's name: the
 * shared files, a folder opened, searched, and sorted in the visitor's
 * browser.
 */
const files = defineExplorerBlock({
  label: "Files",
  description: "A folder tree over a dataset the app was built with",
});

/**
 * A browser over one of the app's datasets, by the dataset's name: the
 * same files a folder at a time, with a search that goes down the
 * folders a visitor opens.
 */
const library = defineBrowserBlock({
  label: "Library",
  description: "Folders a visitor opens, over a dataset the app was built with",
});

/** The page as stored: what a row of a database would hold. */
const stored: Block[] = [
  {
    id: "hero",
    type: "welcome",
    payload: {
      body: "<h1>A page built from <em>blocks</em></h1><p>Each row of this page is a stored config: a type, a payload its adapter answers, and the settings it is drawn with.</p>",
      action: { label: "See the timeline", to: "/timeline" },
    },
  },
  {
    id: "intro",
    type: "article",
    payload: {
      text: "A block's payload is a query, not content.\nThe sermons below are fetched by a block that says only how many.",
    },
  },
  {
    id: "recent",
    type: "sermons",
    payload: { limit: 3 },
    // Fetched again as its payload changes: the builder's side of it.
    settings: { watch: true },
  },
  { id: "week", type: "week", payload: {} },
  {
    id: "recording",
    type: "recording",
    payload: { slug: "faith-and-works" },
    draw: { ratio: "21 / 9" },
  },
  {
    id: "calendar",
    type: "calendar",
    payload: { dataset: "events", heading: "What's on" },
  },
  {
    id: "youth",
    type: "youth",
    payload: { dataset: "events", heading: "Youth" },
  },
  {
    id: "happenings",
    type: "happenings",
    payload: { dataset: "events", heading: "Coming up" },
  },
  {
    id: "news",
    type: "news",
    payload: { dataset: "news", heading: "News" },
  },
  {
    id: "notices",
    type: "notices",
    payload: { dataset: "news", heading: "Notices" },
  },
  {
    id: "archive",
    type: "archive",
    payload: { dataset: "sermons", heading: "Sermon archive" },
  },
  {
    id: "psalms",
    type: "psalms",
    payload: { dataset: "sermons", heading: "The Psalms" },
  },
  {
    id: "featured",
    type: "featured",
    payload: { dataset: "sermons", heading: "Sermons" },
  },
  {
    id: "files",
    type: "files",
    payload: { dataset: "assets", heading: "Shared files" },
  },
  {
    id: "library",
    type: "library",
    payload: { dataset: "assets", heading: "Library" },
  },
];

/**
 * The adapters of the app, by type: what answers the blocks of the page
 * here, and those of every region of the site's pages.
 */
export const adapters = {
  welcome,
  article,
  sermons,
  week,
  recording,
  watching,
  calendar,
  youth,
  news,
  notices,
  archive,
  psalms,
  featured,
  files,
  library,
  happenings,
};

export const useHome = createBlocks("home", {
  adapters,
  initial: { blocks: stored },
});
