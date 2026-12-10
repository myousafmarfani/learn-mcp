import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "learn-mcp-step-02",
    compatibilityDate: "2026-12-10",
    entrypoint,
    env: {
      // The notes live in Workers KV so every copy of the Worker can read them.
      NOTES: bindings.kv({ id: "2f7ad1090d404e8ba8335fcd5636968c" }),
    },
    observability: {
      enabled: true,
    },
  },
});
