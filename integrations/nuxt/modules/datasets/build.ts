import type { Built, Builders, Manifest, Read, Source } from "./type";

import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import type { Bundle } from "@zoobzio/dataset";
import {
  buildDirectoryDataset,
  buildRecordsDataset,
  buildSeriesDataset,
  headOf,
} from "@zoobzio/dataset";
import { createJiti } from "jiti";

import { DATASETS_EXTENSIONS } from "./constant";

/**
 * What builds a dataset of each kind. A dataset is told by the `kind` its
 * `define` marks it with, and a kind that is not here is not built.
 */
export const BUILDERS: Builders = {
  series: (dataset) => buildSeriesDataset(dataset),
  records: (dataset) => buildRecordsDataset(dataset),
  directory: (dataset) => buildDirectoryDataset(dataset),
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

/** Whether what a builder made is a bundle: it holds records, and an index of them. */
const bundled = (value: unknown): value is Bundle =>
  typeof value === "object" &&
  value !== null &&
  "records" in value &&
  Array.isArray(value.records) &&
  "index" in value &&
  typeof value.index === "object" &&
  value.index !== null &&
  "fields" in value.index;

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
  const made = await builder(dataset);
  const json = JSON.stringify(made);
  const hash = createHash("sha256").update(json).digest("hex").slice(0, 10);
  return {
    name: source.name,
    kind: dataset.kind,
    file: `${source.name}.${hash}.json`,
    json,
    // Through JSON, as the file is: the manifest holds it as a browser
    // would read it.
    head: bundled(made) ? JSON.parse(JSON.stringify(headOf(made))) : null,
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
        head: dataset.head,
      },
    ]),
  );
};
