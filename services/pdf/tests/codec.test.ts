import { describe, expect, it } from "vitest";
import { bytes } from "../src/bytes";
import { url } from "../src/url";
import type { Context } from "../src/types";

// Neither codec asks the viewer anything.
const context = {} as Context;

describe("bytes", () => {
  it("reads bytes as a source the viewer opens as it is", () => {
    const file = new Uint8Array([1, 2, 3]);
    expect(bytes.read(file, context)).toEqual({ kind: "bytes", bytes: file });
  });

  it("reads a buffer the same way", () => {
    const buffer = new ArrayBuffer(4);
    expect(bytes.read(buffer, context)).toEqual({
      kind: "bytes",
      bytes: buffer,
    });
  });

  it("writes the document's bytes as they are", () => {
    const document = new Uint8Array([4, 5]);
    expect(bytes.write(document, context)).toBe(document);
  });
});

describe("url", () => {
  it("reads an address as a source the viewer downloads", () => {
    expect(url.read("/files/a.pdf", context)).toEqual({
      kind: "url",
      url: "/files/a.pdf",
    });
  });

  it("writes the document's bytes as they are", () => {
    const document = new Uint8Array([4, 5]);
    expect(url.write(document, context)).toBe(document);
  });
});
