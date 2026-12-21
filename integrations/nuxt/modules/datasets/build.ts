import type { Built, Builders, Manifest, Read, Source } from "./type";

import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import { buildBrowserDataset } from "@zoobzio/browser";
import { buildCalendarDataset } from "@zoobzio/calendar";
import { buildExplorerDataset } from "@zoobzio/explorer";
import { buildTableDataset } from "@zoobzio/table";
import { buildTimelineDataset } from "@zoobzio/timeline";
import { createJiti } from "jiti";

import { DATASETS_EXTENSIONS } from "./constant";

/**
 * What builds a dataset of each kind. A dataset is told by the `kind` its
 * `define` marks it with, and a kind that is not here is not built.
 */
export const BUILDERS: Builders = {
  calendar: (dataset) => buildCalendarDataset(dataset),
  timeline: (dataset) => buildTimelineDataset(dataset),
  table: (dataset) => buildTableDataset(dataset),
  explorer: (dataset) => buildExplorerDataset(dataset),
  browser: (dataset) => buildBrowserDataset(dataset),
};

/**
 * The definitions of a folder: one for each file of it, named as the file
 * is, in the order of their names. None where the folder is not there.
 */
export const scan = (dir: string): Source[] =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true })
        .filter(
          (entry) =>
            entry.isFile() &&
            DATASETS_EXTENSIONS.includes(extname(entry.name)) &&
            !entry.name.endsWith(".d.ts"),
        )
        .map((entry) => ({
          name: basename(entry.name, extname(entry.name)),
          file: join(dir, entry.name),
        }))
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];

/**
 * Reads what a file defines: its default export, TypeScript and all. Read
 * anew each time, so a dev server builds what the file now says.
 */
export const read: Read = (file) =>
  createJiti(file, { moduleCache: false, fsCache: false }).import(file, {
    default: true,
  });

/** Whether a value is a dataset as a `define` leaves one: it names its kind. */
const defined = (value: unknown): value is { kind: string } =>
  typeof value === "object" &&
  value !== null &&
  "kind" in value &&
  typeof value.kind === "string";

/**
 * Builds one dataset: reads its definition, hands it to the builder of
 * its kind, and holds what was built as the JSON a browser is served,
 * under a name that carries its hash. Rejects where the file's default
 * export is no dataset, its kind has no builder, or the build rejects.
 */
export const build = async (
  source: Source,
  builders: Builders = BUILDERS,
  load: Read = read,
): Promise<Built> => {
  const dataset = await load(source.file);
  if (!defined(dataset))
    throw new Error(
      `The dataset "${source.name}" is not defined: ${source.file} must export a dataset as its default`,
    );
  const builder = builders[dataset.kind];
  if (!builder)
    throw new Error(
      `The dataset "${source.name}" is of a kind nothing builds: "${dataset.kind}"`,
    );
  const json = JSON.stringify(await builder(dataset));
  const hash = createHash("sha256").update(json).digest("hex").slice(0, 10);
  return {
    name: source.name,
    kind: dataset.kind,
    file: `${source.name}.${hash}.json`,
    json,
  };
};

/**
 * Builds every dataset of a folder into another, together, and answers
 * with the manifest of them: each by its name, with its kind and the
 * address it is served at under `base`. What the folder held of an
 * earlier build is taken out. Rejects with the first build that does.
 */
export const buildAll = async (
  sources: Source[],
  out: string,
  base: string,
  builders: Builders = BUILDERS,
  load: Read = read,
): Promise<Manifest> => {
  const built = await Promise.all(
    sources.map((source) => build(source, builders, load)),
  );
  await mkdir(out, { recursive: true });
  const kept = new Set(built.map((dataset) => dataset.file));
  for (const held of await readdir(out)) {
    if (!kept.has(held)) await rm(join(out, held), { force: true });
  }
  await Promise.all(
    built.map((dataset) => writeFile(join(out, dataset.file), dataset.json)),
  );
  return Object.fromEntries(
    built.map((dataset) => [
      dataset.name,
      {
        kind: dataset.kind,
        path: `${base.replace(/\/$/, "")}/${dataset.file}`,
      },
    ]),
  );
};
