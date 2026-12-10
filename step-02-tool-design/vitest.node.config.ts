import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

// Runs the same test file in plain Node, for machines where the Workers
// runtime (workerd) cannot start. `npm test` uses the Workers runtime.
export default defineConfig({
  test: { environment: "node" },
  resolve: {
    alias: {
      // Plain Node has no Workers runtime, so give the `cloudflare:workers`
      // import an in-memory KV namespace instead of the real binding.
      "cloudflare:workers": resolve(import.meta.dirname, "test/cloudflare-workers.node.ts"),
    },
  },
});
