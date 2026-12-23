// @vitest-environment node
// The build reads real definitions off a folder, as the module does as an
// app is built, and writes what a browser is served into another. The
// files are read through vitest's own import here: jiti, which reads them
// in a build, does not run inside vitest's VM contexts.
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openCalendarDataset } from "@zoobzio/calendar";
import {
  BUILDERS,
  build,
  buildAll,
  scan,
} from "../../../modules/datasets/build";

const load = async (file: string): Promise<unknown> =>
  (await import(/* @vite-ignore */ file)).default;

const dir = fileURLToPath(new URL("../../data/datasets", import.meta.url));
const events = { name: "events", file: join(dir, "events.ts") };
const broken = { name: "broken", file: join(dir, "broken.ts") };

const outs: string[] = [];
const out = async () => {
  const made = await mkdtemp(join(tmpdir(), "datasets-"));
  outs.push(made);
  return made;
};

afterEach(async () => {
  await Promise.all(
    outs.splice(0).map((made) => rm(made, { recursive: true })),
  );
});

describe("scan", () => {
  it("names each definition by its file, in the order of the names", () => {
    expect(scan(dir)).toEqual([broken, events]);
  });

  it("finds none where the folder is not there", () => {
    expect(scan(join(dir, "none"))).toEqual([]);
  });
});

describe("build", () => {
  it("builds a dataset by its kind, under a name that carries its hash", async () => {
    const builder = vi.fn(async () => ({ built: true }));
    const built = await build(events, { series: builder }, load);
    expect(builder).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "series", timeZone: "UTC" }),
    );
    expect(built.kind).toBe("series");
    expect(built.json).toBe('{"built":true}');
    expect(built.file).toMatch(/^events\.[0-9a-f]{10}\.json$/);
    const again = await build(events, { series: builder }, load);
    expect(again.file).toBe(built.file);
  });

  it("rejects a file that defines no dataset", async () => {
    await expect(build(broken, BUILDERS, load)).rejects.toThrow(
      /"broken" is not defined/,
    );
  });

  it("rejects a kind nothing builds", async () => {
    await expect(build(events, {}, load)).rejects.toThrow(/"series"/);
  });

  it("rejects where the builder does", async () => {
    await expect(
      build(events, { series: () => Promise.reject(new Error("down")) }, load),
    ).rejects.toThrow("down");
  });
});

describe("buildAll", () => {
  it("writes each dataset as a file a calendar opens, and the manifest of them", async () => {
    const to = await out();
    const manifest = await buildAll([events], to, "/_datasets", BUILDERS, load);
    expect(Object.keys(manifest)).toEqual(["events"]);
    expect(manifest.events?.kind).toBe("series");
    const file = manifest.events?.path.replace("/_datasets/", "") ?? "";
    expect(await readdir(to)).toEqual([file]);
    const dataset = openCalendarDataset(
      JSON.parse(await readFile(join(to, file), "utf8")),
    );
    expect(dataset.bundle.records.map((entry) => entry.uid)).toEqual([
      "standup",
    ]);
    expect(dataset.config.fields?.team?.values).toEqual(["Platform"]);
  });

  it("holds the head of each dataset in the manifest, and none of its records", async () => {
    const manifest = await buildAll(
      [events],
      await out(),
      "/_datasets",
      BUILDERS,
      load,
    );
    const head = manifest.events?.head;
    expect(head).toMatchObject({ kind: "series", text: true });
    expect(head).not.toHaveProperty("records");
    expect(head).not.toHaveProperty("index");
    expect(JSON.stringify(head)).not.toContain("standup");
  });

  it("holds no head of what is no bundle", async () => {
    const built = await build(events, { series: async () => ({}) }, load);
    expect(built.head).toBe(null);
  });

  it("serves under the base it is given", async () => {
    const manifest = await buildAll(
      [events],
      await out(),
      "/docs/_datasets/",
      BUILDERS,
      load,
    );
    expect(manifest.events?.path).toMatch(
      /^\/docs\/_datasets\/events\.[0-9a-f]{10}\.json$/,
    );
  });

  it("takes out what an earlier build left", async () => {
    const to = await out();
    await writeFile(join(to, "events.0000000000.json"), "{}");
    await buildAll([events], to, "/_datasets", BUILDERS, load);
    expect(await readdir(to)).toHaveLength(1);
    expect(await readdir(to)).not.toContain("events.0000000000.json");
  });

  it("writes nothing where one fails", async () => {
    const to = await out();
    await expect(
      buildAll([events, broken], to, "/_datasets", BUILDERS, load),
    ).rejects.toThrow(/"broken"/);
    expect(await readdir(to)).toEqual([]);
  });
});
