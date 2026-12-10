// The deliberately bad version, kept beside the good one so the difference is
// visible in code. It is never registered in the Worker; only the test file
// imports it, and only to check that `src/index.ts` does not ship it.
//
// Every flaw below is a mistake learners really make:
//
//   1. One vague name (`notes`) that does not use the words users say, so a
//      client that searches tools by name may never pick it.
//   2. An `action` string instead of four tools, so a harmless list and a
//      destructive delete share one schema and one set of annotations.
//   3. No descriptions, so the model has to guess what each action does.
//   4. A loose schema (`z.any()`, an unbounded string), so wrong calls reach
//      the handler and fail there instead of failing early with a clear message.
//   5. No annotations, so the host cannot tell a read from a delete.
//   6. A module-level Map, so notes live in one Worker copy's memory and vanish
//      when another copy answers or the isolate is recycled.
//   7. Errors thrown as exceptions, so the model gets a stack trace instead of
//      something it can act on.
//   8. Only prose in the result, so a UI cannot read the IDs and dates.

import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// Flaw 6: state in the Worker's memory, shared by every request in one isolate.
const notesMemory = new Map<string, Record<string, unknown>>();

export function registerBadNotesTool(server: McpServer): void {
  server.registerTool(
    "notes",
    {
      // Flaw 1: a vague name. Flaw 3: no title or description.
      inputSchema: z.object({
        // Flaw 4: a loose schema. `z.any()` accepts anything.
        action: z.string(),
        payload: z.any(),
      }),
      // Flaw 5: no annotations, so nothing tells the host this can delete.
    },
    async ({ action, payload }) => {
      if (action === "create") {
        const id = String(Date.now());
        notesMemory.set(id, { id, ...payload });
        // Flaw 8: prose only, so a widget cannot read the ID back.
        return { content: [{ type: "text", text: `Saved note number ${id}.` }] };
      }

      if (action === "delete") {
        notesMemory.delete(String(payload));
        return { content: [{ type: "text", text: "Done." }] };
      }

      if (action === "list") {
        const all = [...notesMemory.values()];
        return { content: [{ type: "text", text: JSON.stringify(all) }] };
      }

      // Flaw 7: an exception, so the model gets an opaque failure.
      throw new Error("Unknown action");
    },
  );
}
