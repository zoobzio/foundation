import type { Codec } from "./types";

/**
 * A file's address in, its bytes out: the viewer downloads the address as
 * it opens, through the host's fetch, and saves the document's bytes as
 * they are.
 */
export const url: Codec<string> = {
  read: (source) => ({ kind: "url", url: source }),
  write: (document) => document,
};
