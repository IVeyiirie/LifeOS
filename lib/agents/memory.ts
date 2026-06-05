/**
 * Structured agent memory layer built on top of Hindsight.
 *
 * Agents can write observations, query past memories, and use recall for context.
 * Falls back to a filesystem journal (JSONL) when Hindsight is unavailable.
 *
 * @see /lib/ai/hindsight.ts for the underlying Hindsight client
 */

import { createHindsightClient } from "@/lib/ai/hindsight";
import type { MemoryEntry } from "@/lib/ai/hindsight";

// ── Types ──────────────────────────────────────────────────────────

export type MemoryType =
  | "observation"
  | "connection"
  | "insight"
  | "recommendation"
  | "summary"
  | "anomaly"
  | "knowledge_gap"
  | "flashcard"
  | "error";

export interface AgentMemoryEntry {
  /** Unique identifier */
  id: string;
  /** Which agent wrote this memory */
  agentId: string;
  /** Type of memory for filtering */
  type: MemoryType;
  /** The content / observation */
  content: string;
  /** ISO timestamp */
  timestamp: string;
  /** Optional tags for filtering */
  tags?: string[];
  /** Optional metadata for structured queries */
  metadata?: Record<string, unknown>;
}

// ── Constants ──────────────────────────────────────────────────────

// ── Agent Memory Store ─────────────────────────────────────────────

/**
 * Write a memory entry to Hindsight (or filesystem fallback).
 *
 * The content is tagged with agentId and memory type so queries can
 * scope results by prefix.
 */
export async function writeMemory(
  entry: Omit<AgentMemoryEntry, "id" | "timestamp">,
): Promise<void> {
  const id = crypto.randomUUID();
  const timestamp = new Date().toISOString();

  const full: AgentMemoryEntry = { ...entry, id, timestamp };

  // ── Primary: try Hindsight ────────────────────────────────────
  const hindsight = createHindsightClient();
  if (hindsight) {
    try {
      const text = formatMemoryText(full);
      await hindsight.retain(
        [
          {
            content: text,
            context: `Life OS agent memory (${entry.type})`,
            document_id: `agent:${entry.agentId}:${id}`,
            tags: ["life-os", "agent", entry.agentId, entry.type],
            metadata: {
              agentId: entry.agentId,
              type: entry.type,
              memoryId: id,
            },
          },
        ],
        { async: true },
      );
    } catch {
      // Hindsight write failed — filesystem journal will catch it
    }
  }

  // ── Dual-write: filesystem journal ────────────────────────────
  await writeMemoryJournal(full);
}

/**
 * Query agent memories from Hindsight.
 *
 * Queries are scoped with agentId and type prefixes so results stay
 * relevant to the calling agent.
 */
export async function queryMemory(
  query: string,
  opts?: {
    agentId?: string;
    type?: MemoryType;
    limit?: number;
  },
): Promise<AgentMemoryEntry[]> {
  const limit = opts?.limit ?? 10;

  // ── Primary: try Hindsight ────────────────────────────────────
  const hindsight = createHindsightClient();
  if (hindsight) {
    try {
      // Build a focused query with structured prefixes for better scoping
      const searchTerms: string[] = [];
      if (opts?.agentId) searchTerms.push(`agent:${opts.agentId}`);
      if (opts?.type) searchTerms.push(`type:${opts.type}`);
      if (query) searchTerms.push(query);

      const searchQuery = searchTerms.join(" ");
      const result = await hindsight.recall(searchQuery, {
        limit,
        types: ["world", "experience", "observation"],
      });

      if (result.memories.length > 0) {
        return parseHindsightResults(result.memories, opts?.agentId);
      }
    } catch {
      // Hindsight query failed — fall through to journal
    }
  }

  // ── Fallback: filesystem journal ──────────────────────────────
  return readMemoryJournal(opts?.agentId, limit, opts?.type);
}

/**
 * Get recent memories for an agent.
 */
export async function getRecentMemories(
  agentId: string,
  limit = 10,
): Promise<AgentMemoryEntry[]> {
  return queryMemory("", { agentId, limit });
}

/**
 * Delete all stored memories for an agent (filesystem journal and Hindsight).
 *
 * Hindsight does not expose a delete endpoint, so this primarily cleans
 * the local journal. Depending on your pruning strategy, old Hindsight
 * entries can be left to age out of context windows.
 */
export async function clearAgentMemories(agentId: string): Promise<void> {
  // Filesystem journal cleanup
  const fs = await import("node:fs");
  const path = await import("node:path");
  const dir = path.join(process.cwd(), ".agents", "memories", agentId);
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch {
    // Directory never existed — nothing to clean
  }
}

// ── Filesystem Journal (JSONL) ─────────────────────────────────────

/**
 * Write a single memory entry as a JSONL line.
 * Stored at `.agents/memories/<agentId>/YYYY-MM-DD.jsonl`
 */
export async function writeMemoryJournal(
  entry: AgentMemoryEntry,
): Promise<void> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");

  const date = entry.timestamp.split("T")[0]!;
  const dir = path.join(process.cwd(), ".agents", "memories", entry.agentId);
  const file = path.join(dir, `${date}.jsonl`);

  await fs.mkdir(dir, { recursive: true });
  await fs.appendFile(file, JSON.stringify(entry) + "\n", "utf-8");
}

/**
 * Read memories from the filesystem journal, newest first.
 * Optionally filter by agentId, type, and limit.
 */
export async function readMemoryJournal(
  agentId?: string,
  limit = 50,
  type?: MemoryType,
): Promise<AgentMemoryEntry[]> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");

  const baseDir = path.join(process.cwd(), ".agents", "memories");

  // If a specific agentId is given, only scan that directory
  const agentDirs: string[] = [];
  if (agentId) {
    agentDirs.push(path.join(baseDir, agentId));
  } else {
    try {
      const dirs = await fs.readdir(baseDir);
      agentDirs.push(
        ...dirs.map((d) => path.join(baseDir, d)),
      );
    } catch {
      return [];
    }
  }

  const entries: AgentMemoryEntry[] = [];

  for (const agentDir of agentDirs) {
    try {
      const files = await fs.readdir(agentDir);
      // Sort newest-first, take last 7 days worth
      const sorted = files
        .filter((f) => f.endsWith(".jsonl"))
        .sort()
        .reverse()
        .slice(0, 7);

      for (const file of sorted) {
        if (entries.length >= limit) break;
        const content = await fs.readFile(
          path.join(agentDir, file),
          "utf-8",
        );
        const lines = content.trim().split("\n").reverse();
        for (const line of lines) {
          if (entries.length >= limit) break;
          try {
            const parsed: AgentMemoryEntry = JSON.parse(line);
            if (type && parsed.type !== type) continue;
            if (agentId && parsed.agentId !== agentId) continue;
            entries.push(parsed);
          } catch {
            // Skip malformed lines
          }
        }
      }
    } catch {
      // Directory doesn't exist — no journal entries
    }
  }

  return entries;
}

// ── Parsing Helpers ────────────────────────────────────────────────

/**
 * Format an AgentMemoryEntry into a hindsight-compatible text string.
 * Uses structured prefixes so search queries can scope by agentId and type.
 */
function formatMemoryText(entry: AgentMemoryEntry): string {
  const tagStr =
    entry.tags && entry.tags.length > 0
      ? `\ntags: ${entry.tags.join(", ")}`
      : "";
  const metaStr =
    entry.metadata && Object.keys(entry.metadata).length > 0
      ? `\nmetadata: ${JSON.stringify(entry.metadata)}`
      : "";

  return [
    `[agent:${entry.agentId}] [type:${entry.type}]`,
    entry.content,
    tagStr,
    metaStr,
  ].join("");
}

/**
 * Parse raw Hindsight MemoryEntry results into AgentMemoryEntry format.
 */
function parseHindsightResults(
  memories: MemoryEntry[],
  defaultAgentId?: string,
): AgentMemoryEntry[] {
  return memories.map((m) => {
    const text = m.text ?? "";
    const agentId =
      text.match(/\[agent:(\S+)\]/)?.[1] ?? defaultAgentId ?? "unknown";
    const type =
      (text.match(/\[type:(\w+)\]/)?.[1] as MemoryType | undefined) ??
      "observation";

    // Strip structured prefixes from the content
    const clean = text
      .replace(/\[agent:\S+\]\s*/g, "")
      .replace(/\[type:\S+\]\s*/g, "")
      .trim();

    const tags = m.metadata?.tags
      ? String(m.metadata.tags).split(", ")
      : [];

    return {
      id: m.id ?? crypto.randomUUID(),
      agentId,
      type,
      content: clean,
      timestamp: m.created_at ?? new Date().toISOString(),
      tags,
      metadata: m.metadata ? { ...m.metadata } : undefined,
    };
  });
}
