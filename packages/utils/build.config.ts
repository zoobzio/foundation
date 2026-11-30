import { defineBuildConfig } from "obuild/config";

export default defineBuildConfig({
  entries: [
    {
      type: "bundle",
      input: [
        "./src/index.ts",
        "./src/dto/index.ts",
        "./src/dao/index.ts",
        "./src/vm/index.ts",
      ],
      outDir: ".dist",
    },
  ],
});
