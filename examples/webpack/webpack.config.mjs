import { fileURLToPath } from "node:url";

export default {
  mode: "production",
  entry: "./src/index.js",
  output: { path: fileURLToPath(new URL("./dist", import.meta.url)), filename: "main.js" },
  // three.js and the pictures are larger than webpack's advice for a page
  performance: { hints: false },
};
