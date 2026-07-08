import { defineConfig } from "vitest/config";

// Pure unit tests only — no DB, no network. Node environment; vite resolves the
// project's NodeNext ".js" import specifiers back to their ".ts" sources.
export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
  },
});
