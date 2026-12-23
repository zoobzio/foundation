import type { Head } from "@zoobzio/dataset";

/** A dataset's definition: its name, and the file that defines it. */
export type Source = {
  name: string;
  file: string;
};

/**
 * What builds the datasets of one kind: handed the dataset as its file
 * defines it, it answers with what a browser is served, as data that
 * survives JSON.
 */
// A builder reads its own kind's definition, which only it knows.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Builder = (dataset: any) => Promise<unknown>;

/** Reads what a file defines: its default export. */
export type Read = (file: string) => Promise<unknown>;

/** The builders, by the kind each builds. */
export type Builders = Record<string, Builder>;

/** A dataset as it was built: the file it is served as, and what is in it. */
export type Built = {
  name: string;
  kind: string;
  file: string;
  json: string;
  head: Head | null;
};

/**
 * The datasets an app was built with, by name: the kind of each, the
 * address it is served at, and its head, all of what was built but the
 * records and their index. What the app's own code reads to know which
 * datasets there are, and to make a service over one before its file is
 * read. The head is `null` for what a builder of the app's own made
 * that is no bundle.
 */
export type Manifest = Record<
  string,
  { kind: string; path: string; head: Head | null }
>;

/** The module's options, under `datasets` in a Nuxt config. */
export type ModuleOptions = {
  /**
   * The folder the datasets are defined in, from the app's root.
   * Defaults to `datasets`.
   */
  dir: string;
};
