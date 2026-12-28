import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
const root = "public/vision/v7-1/";
mkdirSync(root, { recursive: true });
const files = [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  ...["eng", "fra", "deu"].map(
    (lang) =>
      "@tesseract.js-data/" +
      lang +
      "/4.0.0_best_int/" +
      lang +
      ".traineddata.gz",
  ),
];
const resources = files.map((file) => {
  const data = readFileSync("node_modules/" + file);
  const name = file.split("/").pop().replace(".gz", "");
  writeFileSync(root + name, data);
  return {
    name,
    bytes: data.length,
    sha: createHash("sha256").update(data).digest("hex"),
  };
});
for (const [src, dest] of [
  ["tesseract.js/LICENSE.md", "Apache.txt"],
  ["tesseract.js/dist/worker.min.js.LICENSE.txt", "worker.min.js.LICENSE.txt"],
  ["tesseract.js-core/LICENSE", "core-license.txt"],
])
  copyFileSync("node_modules/" + src, root + dest);
writeFileSync("src/vision/resources.json", JSON.stringify(resources));
