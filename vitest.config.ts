import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/*.test.ts"],
    testTimeout: 60_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // the element and its 3D view need a browser: `pnpm test:demo` and `pnpm test:usage` run them in one
      exclude: ["src/**/*.data.ts", "src/element.ts", "src/viewer.ts"],
      reporter: ["text-summary", "html"],
      thresholds: { lines: 93, branches: 83, functions: 92, statements: 92 },
    },
  },
});
