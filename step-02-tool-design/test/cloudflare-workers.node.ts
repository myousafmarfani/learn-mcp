// Stand-in for Cloudflare's `cloudflare:workers` module when the tests run in
// plain Node. `vitest.node.config.ts` points that import here.
import { createFakeNotesKv } from "./fake-kv.ts";

export const env = { NOTES: createFakeNotesKv() };
