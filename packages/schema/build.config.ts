import { defineBuildConfig } from "obuild/config";

export default defineBuildConfig({
  entries: [
    {
      type: "bundle",
      input: [
        "./src/wire/index.ts",
        "./src/data/index.ts",
        "./src/form/index.ts",
        "./src/types.ts",
      ],
      outDir: ".dist",
    },
  ],
});
