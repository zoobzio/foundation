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
};

/**
 * The datasets an app was built with, by name: the kind of each, and the
 * address it is served at. What the app's own code reads to know which
 * datasets there are.
 */
export type Manifest = Record<string, { kind: string; path: string }>;

/** The module's options, under `datasets` in a Nuxt config. */
export type ModuleOptions = {
  /**
   * The folder the datasets are defined in, from the app's root.
   * Defaults to `datasets`.
   */
  dir: string;
};
