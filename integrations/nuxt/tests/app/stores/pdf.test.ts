// Gold standard: stores. Exercised through the shim's real useState semantics
// — the contract under test is the keyed shared container and its defaults.
import { describe, expect, it } from "vitest";
import { createPdfState } from "@zoobzio/pdf";
import { accessPdf } from "../../../app/stores/pdf";

describe("accessPdf", () => {
  it("initializes the container idle at revision zero", () => {
    expect(accessPdf("p1")).toEqual(createPdfState());
  });

  it("same id shares state across calls", () => {
    const first = accessPdf("p1");
    first.revision = 3;
    const second = accessPdf("p1");
    expect(second).toBe(first);
    expect(second.revision).toBe(3);
  });

  it("different ids get independent state", () => {
    const a = accessPdf("p1");
    const b = accessPdf("p2");
    a.status = "loading";
    expect(b.status).toBe("idle");
  });
});
