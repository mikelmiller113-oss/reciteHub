import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { readFileSync } from "node:fs";
export default defineConfig({
  base:"./",build:{assetsInlineLimit:0,chunkSizeWarningLimit:9000}, plugins: [
    tailwind(),
    process.env.WEB_BUILD ? false : viteSingleFile(),
    {
      name: "offline-ocr",
      resolveId(id) {
        if (id === "virtual:english") return "\0" + id;
      },
      load(id) {
        if (id === "\0virtual:english") {
          const read = (path: string) => readFileSync("node_modules/" + path);
          const js =
            read("tesseract.js-core/tesseract-core-lstm.wasm.js") +
            ";\n" +
            read("tesseract.js/dist/worker.min.js");
          const model = read(
            "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
          ).toString("base64");
          return "export default " + JSON.stringify({ js, model });
        }
      },
    },
  ],
});

