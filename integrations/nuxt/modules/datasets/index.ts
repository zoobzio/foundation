import type { Manifest, ModuleOptions } from "./type";

import { mkdirSync, watch } from "node:fs";
import { join, resolve } from "node:path";
import {
  addTemplate,
  addTypeTemplate,
  defineNuxtModule,
  updateTemplates,
  useLogger,
} from "@nuxt/kit";

import { buildAll, scan } from "./build";
import {
  DATASETS_BASE,
  DATASETS_DIR,
  DATASETS_MAX_AGE,
  DATASETS_OUT,
  DATASETS_SETTLE,
} from "./constant";

const MANIFEST = "datasets.mjs";

/**
 * Builds the datasets of an app as the app is built. Every file of the
 * app's `datasets` folder defines one, named as the file is: the module
 * reads each, runs its load, and writes what a browser is served as a
 * file of the app's own, beside its pages. The app's code reads which
 * datasets there are, and where each is served, from `#datasets`.
 *
 * A load that fails fails the build. In a dev server the datasets are
 * built again when a definition changes, and a build that fails then is
 * logged, the last one kept.
 */
export default defineNuxtModule<ModuleOptions>({
  meta: { name: "@zoobzio/nuxt/datasets", configKey: "datasets" },
  defaults: { dir: DATASETS_DIR },
  async setup(options, nuxt) {
    const log = useLogger("datasets");
    const dir = resolve(nuxt.options.rootDir, options.dir);
    // Not the build folder, which Nuxt empties once its modules are set up.
    const out = join(nuxt.options.rootDir, DATASETS_OUT);
    const base = `${nuxt.options.app.baseURL.replace(
      /\/$/,
      "",
    )}${DATASETS_BASE}`;

    let manifest: Manifest = {};

    addTemplate({
      filename: MANIFEST,
      write: true,
      getContents: () =>
        `export const datasets = ${JSON.stringify(manifest, null, 2)};\n`,
    });
    nuxt.options.alias["#datasets"] = join(nuxt.options.buildDir, MANIFEST);

    // The names and the kinds are read off the definitions themselves, so
    // they are known where nothing was built.
    addTypeTemplate({
      filename: "types/datasets.d.ts",
      getContents: () => {
        const members = scan(dir).map(
          ({ name, file }) =>
            `    ${JSON.stringify(name)}: typeof import(${JSON.stringify(
              file.replace(/\.[cm]?[jt]s$/, ""),
            )}).default;`,
        );
        return [
          `declare module "#datasets" {`,
          `  /** The datasets of the app, by name, each as it is defined. */`,
          `  export interface Datasets {`,
          ...members,
          `  }`,
          `  /** The datasets the app was built with: the kind of each, and where it is served. */`,
          `  export const datasets: Record<string, { kind: string; path: string }>;`,
          `}`,
          ``,
        ].join("\n");
      },
    });

    // An app with no dataset serves none, and nothing is loaded.
    if (!scan(dir).length) return;

    mkdirSync(out, { recursive: true });
    nuxt.options.nitro.publicAssets ||= [];
    nuxt.options.nitro.publicAssets.push({
      dir: out,
      baseURL: DATASETS_BASE,
      maxAge: DATASETS_MAX_AGE,
    });

    // Types alone are being written: nothing is loaded.
    // eslint-disable-next-line no-underscore-dangle
    if (nuxt.options._prepare) return;

    manifest = await buildAll(scan(dir), out, base);
    const names = Object.keys(manifest);
    if (names.length) log.info(`Built ${names.length}: ${names.join(", ")}`);

    if (!nuxt.options.dev) return;

    let settle: ReturnType<typeof setTimeout> | undefined;
    const watcher = watch(dir, () => {
      clearTimeout(settle);
      settle = setTimeout(async () => {
        try {
          manifest = await buildAll(scan(dir), out, base);
          await updateTemplates({
            filter: (template) =>
              template.filename === MANIFEST ||
              template.filename === "types/datasets.d.ts",
          });
          log.info("Built again");
        } catch (error) {
          log.error(error);
        }
      }, DATASETS_SETTLE);
    });
    nuxt.hook("close", () => {
      clearTimeout(settle);
      watcher.close();
    });
  },
});
