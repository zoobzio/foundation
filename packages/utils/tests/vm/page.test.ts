import { pageForm } from "@zoobzio/schema/form";
import { pageBody } from "@zoobzio/schema/wire";
import { describe, expect, it } from "vitest";

import { toPageBody, toPageForm } from "../../src/vm";

const PAGE = {
  id: "0b1f4c4e-6f0a-4d0e-9a57-3f0c1c2d4e5f",
  parentId: "5d0c7a52-1c4b-4f6e-8a3d-9b2e1f0a7c64",
  slug: "about",
  position: 0,
  path: "/about",
  title: "About us",
  description: null,
  nav: true,
  children: [],
};

describe("a form of a page", () => {
  it("holds what a page is known by, and an empty field for no description", () => {
    const form = toPageForm(PAGE);
    expect(form).toEqual({
      slug: "about",
      title: "About us",
      description: "",
      nav: true,
    });
    expect(pageForm.parse(form)).toEqual(form);
  });

  it("is written as a body: trimmed, and null for an empty description", () => {
    const body = toPageBody({
      slug: " about ",
      title: "  About us ",
      description: "   ",
      nav: false,
    });
    expect(body).toEqual({
      slug: "about",
      title: "About us",
      description: null,
      nav: false,
    });
    expect(pageBody.parse(body)).toEqual(body);
  });

  it("comes back as it went, the root with no slug among them", () => {
    const root = { ...PAGE, slug: "", description: "Welcome" };
    expect(toPageBody(toPageForm(root))).toEqual({
      slug: "",
      title: "About us",
      description: "Welcome",
      nav: true,
    });
  });
});
