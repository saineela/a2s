import {defineConfig} from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "v2/index": "src/v2/index.ts",
  },
  format: ["esm"],
  target: "node20",
  dts: true,
  clean: true,
  splitting: true,
  sourcemap: true,
  outDir: "dist",
});
