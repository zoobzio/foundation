// The folder of an app its datasets are defined in, by default: one file
// to a dataset, named as the dataset is.
export const DATASETS_DIR = "datasets";

// Where the datasets are built into, from the app's root: a folder a
// build keeps, and the server reads its public files from.
export const DATASETS_OUT = "node_modules/.cache/datasets";

// Where the built datasets are served from, under the app's base.
export const DATASETS_BASE = "/_datasets";

// A built dataset never changes under its name, which carries its hash:
// a browser keeps it for a year.
export const DATASETS_MAX_AGE = 60 * 60 * 24 * 365;

// The files that define a dataset.
export const DATASETS_EXTENSIONS = [".ts", ".mts", ".js", ".mjs"];

// How long the definitions rest after a change before they are built
// again, in a dev server.
export const DATASETS_SETTLE = 150;
