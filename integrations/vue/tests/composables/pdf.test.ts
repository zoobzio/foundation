import { afterAll, afterEach, describe, expect, it } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { usePdf } from "../../src/composables/pdf";
import { makePdf } from "#test/mount/pdf";
import { makeEngine, pdf } from "#test/data/pdf";

const engine = makeEngine();
const cleanup: (() => unknown)[] = [];

afterEach(async () => {
  for (const clean of cleanup.splice(0)) await clean();
});

afterAll(async () => {
  await engine.destroy();
});

/** Runs the composable in a mounted scope and hands back what it gave. */
const use = (name?: string) => {
  const { service } = makePdf(engine);
  let model!: ReturnType<typeof usePdf>;
  const wrapper = mount(
    defineComponent({
      setup() {
        model = usePdf(service, name);
        return () => h("div");
      },
    }),
  );
  cleanup.push(
    () => wrapper.unmount(),
    () => service.destroy(),
  );
  return { service, model, wrapper };
};

describe("usePdf", () => {
  it("draws nothing until a document shows", async () => {
    const { service, model } = use();
    expect(model.drawn.value).toBe(false);
    await service.load(pdf(2));
    expect(model.drawn.value).toBe(true);
    await service.close();
    expect(model.drawn.value).toBe(false);
  });

  it("the tools follow the service", async () => {
    const { service, model } = use();
    const next = () => model.tools.value.find((tool) => tool.key === "next");
    expect(next()?.disabled).toBe(true);
    await service.load(pdf(2));
    expect(next()?.disabled).toBe(false);
    expect(model.groups.value[0]?.name).toBe("panels");
  });

  it("opening the outline's panel reads the outline", async () => {
    const { service, model } = use();
    await service.load(pdf(2));
    expect(service.outline).toEqual([]);
    model.outline();
    expect(model.outlined.value).toBe(true);
    await flushPromises();
    await service.contents();
    expect(service.outline.map((entry) => entry.title)).toEqual([
      "Chapter one",
      "Chapter two",
    ]);
    const tool = model.tools.value.find((entry) => entry.key === "outline");
    expect(tool?.active).toBe(true);
    model.outline(false);
    expect(model.outlined.value).toBe(false);
  });

  it("a new document reads its own outline while the panel is open", async () => {
    const { service, model } = use();
    await service.load(pdf(2));
    model.outline(true);
    await service.load(pdf(3));
    await service.contents();
    expect(service.outline).toHaveLength(2);
    expect(model.outlined.value).toBe(true);
  });

  it("opens and shuts the annotations' panel, whose markers follow the tool", async () => {
    const { service, model } = use();
    await service.load(pdf(1));
    const tool = () =>
      model.tools.value.find((entry) => entry.key === "annotations");
    expect(model.annotated.value).toBe(false);
    expect(tool()?.active).toBe(false);
    tool()?.run();
    expect(model.annotated.value).toBe(true);
    expect(tool()?.active).toBe(true);
    const ink = () => model.markers.value.find((entry) => entry.key === "ink");
    ink()?.run();
    expect(ink()?.active).toBe(true);
    model.annotate(false);
    expect(model.annotated.value).toBe(false);
  });

  it("stops following the service with the scope", async () => {
    const { service, model, wrapper } = use();
    model.outline(true);
    wrapper.unmount();
    await service.load(pdf(2));
    await flushPromises();
    expect(service.outline).toEqual([]);
  });
});
