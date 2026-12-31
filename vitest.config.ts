import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/*.test.ts"],
    testTimeout: 60_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.data.ts"],
      reporter: ["text-summary", "html"],
      thresholds: { lines: 93, branches: 71, functions: 89, statements: 85 },
    },
  },
});
