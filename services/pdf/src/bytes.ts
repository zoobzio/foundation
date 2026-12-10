import type { Bytes, Codec } from "./types";

/**
 * A file's bytes, in and out: what a file input or a fetch gives, opened
 * as it is, and the document's bytes as they are saved.
 */
export const bytes: Codec<Bytes | ArrayBuffer> = {
  read: (source) => ({ kind: "bytes", bytes: source }),
  write: (document) => document,
};
