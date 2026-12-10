import type { PdfProps } from "../../src/types/components/pdf";
import type { Bytes } from "@zoobzio/pdf";

import { afterAll, afterEach, describe, expect, it } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import Pdf from "../../src/components/pdf.vue";
import { makePdf } from "#test/mount/pdf";
import { box, makeEngine, pdf } from "#test/data/pdf";

const engine = makeEngine();
const cleanup: (() => unknown)[] = [];

const mountPdf = (
  props: PdfProps<Bytes, Bytes>,
  slots: Record<string, string> = {},
) => {
  const wrapper = mount(Pdf<Bytes, Bytes>, {
    props,
    slots,
    attachTo: document.body,
  });
  cleanup.push(() => wrapper.unmount());
  return wrapper;
};

const make = (
  ...rest: Parameters<typeof makePdf> extends [unknown, ...infer R] ? R : never
) => {
  const made = makePdf(engine, ...rest);
  cleanup.push(() => made.service.destroy());
  return made;
};

/** A mounted viewer over a document of `count` pages. */
const shown = async (count = 3) => {
  const { service, state } = make();
  const wrapper = mountPdf({ service });
  await service.load(pdf(count));
  service.resize(box);
  await flushPromises();
  return { service, state, wrapper };
};

afterEach(async () => {
  for (const clean of cleanup.splice(0)) await clean();
  document.body.innerHTML = "";
});

afterAll(async () => {
  await engine.destroy();
});

describe("pdf", () => {
  it("stands idle with every tool disabled until a document is loaded", () => {
    const { service } = make();
    const wrapper = mountPdf({ service });
    expect(wrapper.get(".f-data-pdf").attributes("data-status")).toBe("idle");
    expect(wrapper.get(".f-data-pdf-notice").text()).toBe("No document");
    const tools = wrapper.findAll(".f-data-pdf-tool");
    expect(tools).toHaveLength(12);
    expect(tools.every((tool) => tool.attributes("disabled") === "")).toBe(
      true,
    );
    expect(wrapper.get(".f-data-pdf-page").attributes("disabled")).toBe("");
    expect(wrapper.get(".f-data-pdf-query").attributes("disabled")).toBe("");
  });

  it("says it is loading, then draws the pages through EmbedPDF's stage", async () => {
    const { service } = make();
    const wrapper = mountPdf({ service });
    const pending = service.load(pdf(3));
    await nextTick();
    expect(wrapper.get(".f-data-pdf-notice").text()).toBe("Loading…");
    await pending;
    await flushPromises();
    expect(wrapper.get(".f-data-pdf").attributes("data-status")).toBe("ready");
    expect(wrapper.find(".f-data-pdf-notice").exists()).toBe(false);
    expect(wrapper.find(".f-data-pdf-pages").exists()).toBe(true);
    expect(wrapper.emitted("loaded")?.at(0)).toEqual([
      { id: "test-pdf", revision: 1, pages: 3 },
    ]);
  });

  it("says a document could not be opened, with the code", async () => {
    const { service } = make();
    const wrapper = mountPdf({ service });
    await service.load(new Uint8Array([1, 2, 3]));
    await flushPromises();
    const notice = wrapper.get(".f-data-pdf-notice");
    expect(notice.text()).toBe("The document could not be opened");
    expect(notice.attributes("data-code")).toBe(service.error?.code);
    expect(wrapper.emitted("failed")).toHaveLength(1);
  });

  it("relays closed, and stands idle again", async () => {
    const { service, wrapper } = await shown();
    await service.close();
    await flushPromises();
    expect(wrapper.emitted("closed")).toHaveLength(1);
    expect(wrapper.find(".f-data-pdf-pages").exists()).toBe(false);
    expect(wrapper.get(".f-data-pdf-notice").text()).toBe("No document");
  });

  it("the pager reads the page and goes to the one typed", async () => {
    const { service, wrapper } = await shown(3);
    const input = wrapper.get<HTMLInputElement>(".f-data-pdf-page");
    expect(input.element.value).toBe("1");
    expect(input.attributes("max")).toBe("3");
    expect(wrapper.get(".f-data-pdf-total").text()).toBe("/ 3");
    await input.setValue("3");
    expect(service.page).toBe(3);
    input.element.value = "9";
    await input.trigger("change");
    expect(service.page).toBe(3);
    expect(input.element.value).toBe("3");
  });

  it("the page tools walk the document and disable at its ends", async () => {
    const { service, wrapper } = await shown(2);
    const tool = (key: string) => wrapper.get(`[data-tool="${key}"]`);
    expect(tool("previous").attributes("disabled")).toBe("");
    await tool("next").trigger("click");
    expect(service.page).toBe(2);
    expect(tool("next").attributes("disabled")).toBe("");
    expect(tool("previous").attributes("disabled")).toBe(undefined);
  });

  it("the zoom tools step, the fit modes press, and the readout follows", async () => {
    const { service, wrapper } = await shown();
    const tool = (key: string) => wrapper.get(`[data-tool="${key}"]`);
    service.scale(1);
    await nextTick();
    expect(wrapper.get(".f-data-pdf-zoom").text()).toBe("100%");
    await tool("zoomIn").trigger("click");
    expect(service.zoom).toBeGreaterThan(1);
    expect(wrapper.get(".f-data-pdf-zoom").text()).not.toBe("100%");
    await tool("fit-width").trigger("click");
    expect(tool("fit-width").attributes("aria-pressed")).toBe("true");
    expect(tool("fit-page").attributes("aria-pressed")).toBe("false");
    expect(tool("zoomIn").attributes("aria-pressed")).toBe(undefined);
  });

  it("the pointer's tools press as the tool changes", async () => {
    const { service, wrapper } = await shown();
    const tool = (key: string) => wrapper.get(`[data-tool="${key}"]`);
    expect(tool("pointer").attributes("aria-pressed")).toBe("true");
    await tool("pan").trigger("click");
    expect(service.tool).toBe("pan");
    expect(tool("pan").attributes("aria-pressed")).toBe("true");
    expect(tool("pointer").attributes("aria-pressed")).toBe("false");
  });

  it("searches as the visitor types and moves between the hits", async () => {
    const { service, wrapper } = await shown(4);
    const hit = (direction: string) =>
      wrapper.get(`.f-data-pdf-hit[data-direction="${direction}"]`);
    expect(hit("next").attributes("disabled")).toBe("");
    await wrapper.get(".f-data-pdf-query").setValue("needle");
    await service.find("needle");
    await flushPromises();
    expect(wrapper.get(".f-data-pdf-count").text()).toBe("1 / 2");
    expect(wrapper.get(".f-data-pdf-count").attributes("data-hits")).toBe("2");
    await hit("next").trigger("click");
    expect(service.search.hit).toBe(2);
    await hit("previous").trigger("click");
    expect(service.search.hit).toBe(1);
    await wrapper.get(".f-data-pdf-search").trigger("submit");
    expect(service.search.hit).toBe(2);
  });

  it("the outline's tool opens its panel, whose rows expand and are followed", async () => {
    const { service, wrapper } = await shown(4);
    expect(wrapper.find(".f-data-pdf-outline").exists()).toBe(false);
    await wrapper.get('[data-tool="outline"]').trigger("click");
    await service.contents();
    await flushPromises();
    expect(wrapper.get(".f-data-pdf").attributes("data-outlined")).toBe("true");
    expect(
      wrapper.findAll(".f-data-pdf-entry").map((entry) => entry.text()),
    ).toEqual(["Chapter one", "Chapter two"]);
    const first = wrapper.get(".f-data-pdf-row");
    expect(first.attributes("aria-expanded")).toBe("false");
    expect(first.attributes("aria-level")).toBe("1");
    await wrapper.get(".f-data-pdf-twist").trigger("click");
    await flushPromises();
    expect(wrapper.findAll(".f-data-pdf-row")).toHaveLength(3);
    expect(
      wrapper.findAll(".f-data-pdf-row")[1]?.attributes("data-depth"),
    ).toBe("1");
    await wrapper.findAll(".f-data-pdf-entry")[2]?.trigger("click");
    expect(service.page).toBe(4);
    await wrapper.get('[data-tool="outline"]').trigger("click");
    expect(wrapper.find(".f-data-pdf-outline").exists()).toBe(false);
  });

  it("leaves out what the feature set turns off", () => {
    const { service } = make({ search: false, outline: false, print: false });
    const wrapper = mountPdf({ service });
    expect(wrapper.find(".f-data-pdf-search").exists()).toBe(false);
    expect(wrapper.find('[data-tool="outline"]').exists()).toBe(false);
    expect(wrapper.find('[data-tool="print"]').exists()).toBe(false);
    expect(wrapper.find('[data-tool="download"]').exists()).toBe(true);
  });

  it("passthrough reaches the parts, and slots replace them", async () => {
    const { service } = make();
    const wrapper = mountPdf(
      {
        service,
        pt: {
          stage: { id: "stage" },
          tool: (tool) => ({ title: tool.key }),
        },
      },
      {
        idle: "<p class='custom-idle'>Pick a file</p>",
        toolLabel: "<i class='icon' />",
        zoom: "<b class='custom-zoom' />",
      },
    );
    expect(wrapper.get(".f-data-pdf-stage").attributes("id")).toBe("stage");
    expect(wrapper.get('[data-tool="next"]').attributes("title")).toBe("next");
    expect(wrapper.get(".custom-idle").text()).toBe("Pick a file");
    expect(wrapper.find(".f-data-pdf-notice").exists()).toBe(false);
    expect(wrapper.get('[data-tool="next"]').find(".icon").exists()).toBe(true);
    expect(wrapper.get('[data-tool="next"]').attributes("aria-label")).toBe(
      "Next page",
    );
    expect(wrapper.find(".custom-zoom").exists()).toBe(true);
    expect(wrapper.find(".f-data-pdf-zoom").exists()).toBe(false);
  });

  it("exposes its context", async () => {
    const { service, wrapper } = await shown();
    const { ctx } = wrapper.vm as unknown as {
      ctx: { id: string; pdf: unknown; outlined: boolean; outline: () => void };
    };
    expect(ctx.id).toBe("pdf");
    expect(ctx.pdf).toBe(service);
    expect(ctx.outlined).toBe(false);
  });
});
