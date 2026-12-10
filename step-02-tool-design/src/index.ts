import { createMcpHandler } from "agents/mcp/server";
import { env } from "cloudflare:workers";
import { createNotesServer } from "./notes.ts";

// One handler for the whole Worker. The factory runs once per request and
// builds a fresh server bound to that request's KV namespace, so no note data
// is ever kept in the Worker's memory between calls.
const handler = createMcpHandler(() => createNotesServer(env.NOTES));

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
