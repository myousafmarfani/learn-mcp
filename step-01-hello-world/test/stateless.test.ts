import { describe, expect, it } from "vitest";
import worker from "../src/index";

const MCP_URL = "http://localhost/mcp";
const PROTOCOL_VERSION = "2026-07-28";

type JsonRpcResponse = {
  jsonrpc: "2.0";
  id: number;
  result?: {
    structuredContent?: Record<string, unknown>;
    content?: Array<{ type: string; text?: string }>;
    isError?: boolean;
    tools?: Array<{ name: string }>;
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

describe("learn-mcp-step-01", () => {
  it("lists the greet and get_time tools", async () => {
    const res = await send({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
      params: { _meta: envelope() },
    });

    const names = res.result?.tools?.map((tool) => tool.name) ?? [];
    expect(names).toEqual(expect.arrayContaining(["greet", "get_time"]));
  });

  it("keeps 20 concurrent greetings apart", async () => {
    const names = Array.from({ length: 20 }, (_, index) => `Person ${index + 1}`);

    const responses = await Promise.all(
      names.map((name, index) => callTool("greet", index + 1, { name })),
    );

    responses.forEach((res, index) => {
      expect(res.error).toBeUndefined();
      expect(res.result?.structuredContent?.greeting).toBe(
        `Hello, ${names[index]}! Welcome to Stockroom.`,
      );
    });
  });

  it("returns a recoverable error for an unknown time zone", async () => {
    const res = await callTool("get_time", 99, { timezone: "Mars/Olympus" });

    expect(res.error).toBeUndefined();
    expect(res.result?.isError).toBe(true);
  });
});
