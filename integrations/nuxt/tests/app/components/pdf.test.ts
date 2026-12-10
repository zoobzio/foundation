// The pdf wrapper: its tools as icons, and its text in the visitor's
// locale.
import type { Bytes, Service } from "@zoobzio/pdf";

import { afterAll, afterEach, describe, expect, it } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import Pdf from "../../../app/components/pdf";
import { createPdf } from "../../../app/factories/pdf";
import { makeEngine, passthrough, pdf } from "#test/data/pdf";

const engine = makeEngine();
const cleanup: (() => unknown)[] = [];

afterEach(async () => {
  for (const clean of cleanup.splice(0)) await clean();
  document.body.innerHTML = "";
});

afterAll(async () => {
  await engine.destroy();
});

const mountPdf = (id: string) => {
  const service: Service<Bytes, Bytes> = createPdf<Bytes, Bytes>(id, {
    read: passthrough.read,
    write: passthrough.write,
    engine,
  })();
  const wrapper = mount(Pdf<Bytes, Bytes>, {
    props: { service },
    attachTo: document.body,
  });
  cleanup.push(
    () => wrapper.unmount(),
    () => service.destroy(),
  );
  return { service, wrapper };
};

describe("pdf wrapper", () => {
  it("draws each tool as its icon, named in the visitor's locale", () => {
    const { wrapper } = mountPdf("icons");
    const next = wrapper.get('[data-tool="next"]');
    expect(next.attributes("aria-label")).toBe("Next page");
    expect(next.attributes("title")).toBe("Next page");
    expect(next.find(".f-span").exists()).toBe(false);
    expect(next.find("svg").exists()).toBe(true);
    for (const tool of wrapper.findAll(".f-data-pdf-tool")) {
      expect(tool.find("svg").exists()).toBe(true);
    }
  });

  it("reads its inputs, its search, and its notices from the contract", async () => {
    const { service, wrapper } = mountPdf("texts");
    expect(wrapper.get(".f-data-pdf-notice").text()).toBe("No document");
    expect(wrapper.get(".f-data-pdf-page").attributes("aria-label")).toBe(
      "Page",
    );
    const query = wrapper.get(".f-data-pdf-query");
    expect(query.attributes("aria-label")).toBe("Search");
    expect(query.attributes("placeholder")).toBe("Search");
    const hit = wrapper.get('.f-data-pdf-hit[data-direction="next"]');
    expect(hit.attributes("aria-label")).toBe("Next");
    expect(hit.find("svg").exists()).toBe(true);

    await service.load(new Uint8Array([1, 2, 3]));
    await flushPromises();
    const notice = wrapper.get(".f-data-pdf-notice");
    expect(notice.text()).toBe("The document could not be opened");
    expect(notice.attributes("data-code")).toBe(service.error?.code);
    expect(notice.attributes("role")).toBe("status");
  });

  it("draws the outline's twists as icons, named by what they do", async () => {
    const { service, wrapper } = mountPdf("outline");
    await service.load(pdf(4));
    await flushPromises();
    await wrapper.get('[data-tool="outline"]').trigger("click");
    await service.contents();
    await flushPromises();
    const twist = wrapper.get(".f-data-pdf-twist");
    expect(twist.attributes("aria-label")).toBe("Expand");
    expect(twist.find("svg").exists()).toBe(true);
    await twist.trigger("click");
    await flushPromises();
    expect(wrapper.get(".f-data-pdf-twist").attributes("aria-label")).toBe(
      "Collapse",
    );
  });
});
