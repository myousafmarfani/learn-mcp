import { describe, expect, it } from "vitest";
import worker from "../src/index";

const MCP_URL = "http://localhost/mcp";
const PROTOCOL_VERSION = "2026-07-28";

type ToolListing = {
  name: string;
  description?: string;
  annotations?: {
    readOnlyHint?: boolean;
    destructiveHint?: boolean;
    idempotentHint?: boolean;
    openWorldHint?: boolean;
  };
};

type JsonRpcResponse = {
  jsonrpc: "2.0";
  id: number;
  result?: {
    structuredContent?: Record<string, unknown>;
    content?: Array<{ type: string; text?: string }>;
    isError?: boolean;
    tools?: ToolListing[];
  };
  error?: { code: number; message: string };
};

function envelope() {
  return {
    "io.modelcontextprotocol/protocolVersion": PROTOCOL_VERSION,
    "io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
    "io.modelcontextprotocol/clientCapabilities": {},
  };
}

async function send(body: unknown): Promise<JsonRpcResponse> {
  const message = body as { method?: string; params?: { name?: string } };
  const headers: Record<string, string> = {
    host: "localhost",
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
    "mcp-protocol-version": PROTOCOL_VERSION,
    "mcp-method": message.method ?? "",
  };
  if (message.method === "tools/call" && message.params?.name) {
    headers["mcp-name"] = message.params.name;
  }

  const response = await worker.fetch(
    new Request(MCP_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
    {} as Env,
    {} as ExecutionContext,
  );

  const text = await response.text();

  // The handler answers with plain JSON unless a tool emits a notification first.
  if ((response.headers.get("content-type") ?? "").includes("text/event-stream")) {
    const frame = text.split("\n").find((line) => line.startsWith("data: "));
    if (!frame) throw new Error(`No data frame in SSE response: ${text}`);
    return JSON.parse(frame.slice("data: ".length)) as JsonRpcResponse;
  }

  return JSON.parse(text) as JsonRpcResponse;
}

function callTool(name: string, id: number, args: Record<string, unknown>) {
  return send({
    jsonrpc: "2.0",
    id,
    method: "tools/call",
    params: { name, arguments: args, _meta: envelope() },
  });
}

async function listTools(): Promise<ToolListing[]> {
  const res = await send({
    jsonrpc: "2.0",
    id: 1,
    method: "tools/list",
    params: { _meta: envelope() },
  });
  return res.result?.tools ?? [];
}

describe("learn-mcp-step-02 notes tools", () => {
  it("lists the four notes tools with their annotations", async () => {
    const tools = await listTools();
    const names = tools.map((tool) => tool.name);

    expect(names).toEqual(
      expect.arrayContaining(["list_notes", "get_note", "create_note", "delete_note"]),
    );

    const listNotes = tools.find((tool) => tool.name === "list_notes");
    const deleteNote = tools.find((tool) => tool.name === "delete_note");

    expect(listNotes?.annotations?.readOnlyHint).toBe(true);
    expect(deleteNote?.annotations?.readOnlyHint).toBe(false);
    expect(deleteNote?.annotations?.destructiveHint).toBe(true);

    // Names are search keys, so each description should open in the user's words.
    expect(listNotes?.description?.toLowerCase()).toContain("list");
    expect(deleteNote?.description?.toLowerCase()).toContain("delete");
  });

  it("creates a note and reads the same note back", async () => {
    const body = `Wants the spring price list by Friday (${crypto.randomUUID()})`;

    const created = await callTool("create_note", 2, {
      title: "Call with Karachi Foods",
      body,
      tags: ["pricing", "pricing", "follow-up"],
    });

    expect(created.error).toBeUndefined();
    const note = created.result?.structuredContent?.note as
      | { id: string; body: string; tags: string[] }
      | undefined;
    expect(note?.body).toBe(body);
    // Duplicate tags are dropped before the note is stored.
    expect(note?.tags).toEqual(["pricing", "follow-up"]);

    const fetched = await callTool("get_note", 3, { id: note?.id });
    expect(fetched.error).toBeUndefined();
    expect(fetched.result?.structuredContent?.note).toMatchObject({ id: note?.id, body });
  });

  it("deletes a note, then reports a recoverable error for it", async () => {
    const created = await callTool("create_note", 4, {
      title: "Note to remove",
      body: "This note is deleted by the test.",
    });
    const id = (created.result?.structuredContent?.note as { id: string }).id;

    const deleted = await callTool("delete_note", 5, { id });
    expect(deleted.error).toBeUndefined();
    expect(deleted.result?.structuredContent?.deleted).toMatchObject({
      id,
      title: "Note to remove",
    });

    const after = await callTool("get_note", 6, { id });
    expect(after.error).toBeUndefined();
    expect(after.result?.isError).toBe(true);
    expect(after.result?.content?.[0]?.text).toContain("list_notes");
  });

  it("returns a recoverable error for an unknown note ID", async () => {
    const res = await callTool("get_note", 7, { id: "no-such-note" });

    expect(res.error).toBeUndefined();
    expect(res.result?.isError).toBe(true);
    expect(res.result?.content?.[0]?.text).toContain("list_notes");
  });

  it("does not ship the deliberately bad tool", async () => {
    const names = (await listTools()).map((tool) => tool.name);
    expect(names).not.toContain("notes");
  });
});
