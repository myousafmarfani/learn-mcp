import { defineConfig } from "vitest/config";

// Runs the same test file in plain Node, for machines where the Workers
// runtime (workerd) cannot start. `npm test` uses the Workers runtime.
export default defineConfig({
  test: { environment: "node" },
});
