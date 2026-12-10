import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const SERVER_NAME = "learn-mcp-step-01";
const SERVER_VERSION = "1.0.0";
const DEFAULT_TIME_ZONE = "UTC";

function buildServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  server.registerTool(
    "greet",
    {
      title: "Greet a person",
      description:
        "Return a short, friendly greeting for one person by name. Use it when the user asks you to greet someone, say hello, or welcome a person. It reads nothing and changes nothing.",
      inputSchema: z.object({
        name: z
          .string()
          .trim()
          .min(1)
          .max(80)
          .describe("The person's name, for example 'Ayesha'."),
      }),
      outputSchema: z.object({
        greeting: z.string().describe("The greeting to show the user."),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ name }) => {
      const greeting = `Hello, ${name}! Welcome to Stockroom.`;
      return {
        content: [{ type: "text", text: greeting }],
        structuredContent: { greeting },
      };
    },
  );

  server.registerTool(
    "get_time",
    {
      title: "Get the current time",
      description:
        "Return the current date and time in one time zone. Use it when the user asks what time or date it is somewhere. Defaults to UTC when no time zone is given.",
      inputSchema: z.object({
        timezone: z
          .string()
          .trim()
          .min(1)
          .optional()
          .describe(
            "An IANA time zone name such as 'Asia/Karachi' or 'Europe/London'. Defaults to 'UTC'.",
          ),
      }),
      outputSchema: z.object({
        timezone: z.string().describe("The time zone the time was read in."),
        iso: z.string().describe("The current time in ISO 8601 format, in UTC."),
        local: z.string().describe("The same time formatted for people, in the chosen zone."),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ timezone }) => {
      const timeZone = timezone ?? DEFAULT_TIME_ZONE;
      const now = new Date();

      let local: string;
      try {
        local = new Intl.DateTimeFormat("en-US", {
          timeZone,
          dateStyle: "full",
          timeStyle: "long",
        }).format(now);
      } catch {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Unknown time zone "${timeZone}". Use an IANA name such as "Asia/Karachi" or "UTC".`,
            },
          ],
        };
      }

      const result = { timezone: timeZone, iso: now.toISOString(), local };
      return {
        content: [{ type: "text", text: `${result.local} (${result.iso})` }],
        structuredContent: result,
      };
    },
  );

  return server;
}

// One handler for the whole Worker; a fresh McpServer is built for every request.
const handler = createMcpHandler(() => buildServer());

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
