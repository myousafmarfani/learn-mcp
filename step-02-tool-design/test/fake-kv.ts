// An in-memory stand-in for Workers KV, used only by the plain-Node test run.
// It covers the four calls the notes tools make: get, put, delete and list.
// The Workers test run uses real (local) KV through the Vitest plugin.
export function createFakeNotesKv(): KVNamespace {
  const store = new Map<string, string>();

  return {
    async get(key: string) {
      return store.get(key) ?? null;
    },
    async put(key: string, value: string) {
      store.set(key, String(value));
    },
    async delete(key: string) {
      store.delete(key);
    },
    async list(options: { prefix?: string; limit?: number; cursor?: string } = {}) {
      const prefix = options.prefix ?? "";
      const limit = options.limit ?? 1000;
      // Real KV lists keys in lexicographic order; the cursor is opaque, so an
      // offset is a fair stand-in.
      const names = [...store.keys()].filter((name) => name.startsWith(prefix)).sort();
      const start = options.cursor ? Number(options.cursor) : 0;
      const page = names.slice(start, start + limit);
      const complete = start + limit >= names.length;

      return {
        keys: page.map((name) => ({ name })),
        list_complete: complete,
        ...(complete ? {} : { cursor: String(start + limit) }),
      };
    },
  } as unknown as KVNamespace;
}
