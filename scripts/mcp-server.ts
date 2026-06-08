#!/usr/bin/env node
/**
 * Life OS MCP server (stdio JSON-RPC 2.0).
 *
 * Cursor / Claude Desktop config example:
 * {
 *   "mcpServers": {
 *     "life-os": {
 *       "command": "npx",
 *       "args": ["tsx", "scripts/mcp-server.ts"],
 *       "cwd": "/path/to/Benthe-App",
 *       "env": { "DEEPSEEK_API_KEY": "..." }
 *     }
 *   }
 * }
 *
 * Run standalone: npm run mcp
 * Not bundled into Next.js — separate Node process only.
 */

import * as readline from "node:readline";
import { runBuiltinReadTool } from "../lib/agents/harness/builtin-read-tools";
import { executeHarnessAction } from "../lib/agents/harness/tools";

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
};

type McpTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
};

const TOOLS: McpTool[] = [
  {
    name: "search_notes",
    description: "Full-text search over Life OS notes",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "number" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_note",
    description: "Read a note by slug",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string" } },
      required: ["slug"],
    },
  },
  {
    name: "list_tasks",
    description: "List open tasks",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "number" } },
    },
  },
  {
    name: "list_habits",
    description: "List habits",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "number" } },
    },
  },
  {
    name: "web_search",
    description: "Search the public web",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string" },
        limit: { type: "number" },
      },
      required: ["query"],
    },
  },
  {
    name: "review_notes",
    description: "Review recently updated notes with snippets",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "number" }, days: { type: "number" } },
    },
  },
  {
    name: "list_inbox",
    description: "List inbox captures",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["pending", "triaged", "dismissed"] },
        limit: { type: "number" },
      },
    },
  },
  {
    name: "get_day_overview",
    description: "Day engine overview — routines, inbox, suggestions",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "recall_memories",
    description: "Recall agent memories from Hindsight",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string" }, limit: { type: "number" } },
    },
  },
  {
    name: "create_habit",
    description: "Create a new habit (requires approval in app; MCP executes directly)",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        slug: { type: "string" },
        description: { type: "string" },
        frequency: { type: "string", enum: ["daily", "weekly", "monthly"] },
      },
      required: ["title"],
    },
  },
  {
    name: "create_task",
    description: "Create a task",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        description: { type: "string" },
        priority: { type: "string", enum: ["low", "medium", "high"] },
        dueDate: { type: "string" },
      },
      required: ["title"],
    },
  },
];

function send(result: unknown, id?: string | number | null): void {
  const payload = JSON.stringify({ jsonrpc: "2.0", id: id ?? null, result });
  process.stdout.write(payload + "\n");
}

function sendError(
  code: number,
  message: string,
  id?: string | number | null,
): void {
  const payload = JSON.stringify({
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code, message },
  });
  process.stdout.write(payload + "\n");
}

async function callTool(
  name: string,
  args: Record<string, unknown>,
): Promise<{ content: { type: string; text: string }[] }> {
  const readTools = new Set([
    "search_notes",
    "get_note",
    "list_tasks",
    "list_habits",
    "web_search",
    "review_notes",
    "list_inbox",
    "get_day_overview",
    "recall_memories",
  ]);

  if (readTools.has(name)) {
    const mappedName = name === "list_tasks" ? "list_open_tasks" : name;
    const result = await runBuiltinReadTool(mappedName, args);
    if (!result.ok) throw new Error(result.error);
    return {
      content: [{ type: "text", text: JSON.stringify(result.data, null, 2) }],
    };
  }

  if (name === "create_habit") {
    const exec = await executeHarnessAction({
      type: "create_habit",
      title: String(args.title ?? ""),
      slug: args.slug ? String(args.slug) : undefined,
      description: args.description ? String(args.description) : undefined,
      frequency: args.frequency as "daily" | "weekly" | "monthly" | undefined,
    });
    if (!exec.ok) throw new Error(exec.error);
    return {
      content: [{ type: "text", text: JSON.stringify(exec.result, null, 2) }],
    };
  }

  if (name === "create_task") {
    const exec = await executeHarnessAction({
      type: "create_task",
      title: String(args.title ?? ""),
      description: args.description ? String(args.description) : undefined,
      priority: args.priority as "low" | "medium" | "high" | undefined,
      dueDate: args.dueDate ? String(args.dueDate) : undefined,
    });
    if (!exec.ok) throw new Error(exec.error);
    return {
      content: [{ type: "text", text: JSON.stringify(exec.result, null, 2) }],
    };
  }

  throw new Error(`Unknown tool: ${name}`);
}

async function handleRequest(req: JsonRpcRequest): Promise<void> {
  const { id, method, params } = req;

  if (method === "initialize") {
    send(
      {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "life-os", version: "0.1.0" },
      },
      id,
    );
    return;
  }

  if (method === "notifications/initialized") {
    return;
  }

  if (method === "tools/list") {
    send({ tools: TOOLS }, id);
    return;
  }

  if (method === "tools/call") {
    const toolName = String(params?.name ?? "");
    const toolArgs = (params?.arguments ?? {}) as Record<string, unknown>;
    try {
      const result = await callTool(toolName, toolArgs);
      send(result, id);
    } catch (err) {
      sendError(
        -32000,
        err instanceof Error ? err.message : "Tool failed",
        id,
      );
    }
    return;
  }

  if (method === "ping") {
    send({}, id);
    return;
  }

  sendError(-32601, `Method not found: ${method}`, id);
}

const rl = readline.createInterface({
  input: process.stdin,
  terminal: false,
});

rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  void (async () => {
    try {
      const req = JSON.parse(trimmed) as JsonRpcRequest;
      await handleRequest(req);
    } catch {
      sendError(-32700, "Parse error");
    }
  })();
});

process.stderr.write("[life-os-mcp] stdio server ready\n");
