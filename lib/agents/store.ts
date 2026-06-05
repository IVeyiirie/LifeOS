/**
 * Agent Store
 *
 * Filesystem-first store for agent definitions and run history.
 * Agent definitions stored as individual JSON files under `.agents/definitions/`.
 * Run history stored as daily JSONL files under `.agents/runs/<agent-id>/`.
 *
 * Phase 5b — Life OS Agent Runtime
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

import type { AgentDefinition, AgentRun } from "./types";

// ── Paths ──────────────────────────────────────────────────────────

const AGENTS_DIR = path.join(process.cwd(), ".agents");
const DEFINITIONS_DIR = path.join(AGENTS_DIR, "definitions");
const RUNS_DIR = path.join(AGENTS_DIR, "runs");

// ── Internal helpers ───────────────────────────────────────────────

function ensureDefinitionsDir(): void {
  if (!existsSync(DEFINITIONS_DIR)) {
    mkdirSync(DEFINITIONS_DIR, { recursive: true });
  }
}

function ensureRunsDir(agentId: string): string {
  const dir = path.join(RUNS_DIR, agentId);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function definitionFilePath(id: string): string {
  return path.join(DEFINITIONS_DIR, `${id}.json`);
}

function dailyRunsFileName(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}.jsonl`;
}

function dailyRunsFilePath(agentId: string): string {
  return path.join(RUNS_DIR, agentId, dailyRunsFileName());
}

function nowISO(): string {
  return new Date().toISOString();
}

// ── Agent definition CRUD ──────────────────────────────────────────

/**
 * List all stored agent definitions.
 */
export function listAgents(): AgentDefinition[] {
  ensureDefinitionsDir();
  const files = readdirSync(DEFINITIONS_DIR).filter((f) => f.endsWith(".json"));
  const agents: AgentDefinition[] = [];

  for (const file of files) {
    try {
      const raw = readFileSync(path.join(DEFINITIONS_DIR, file), "utf-8");
      const agent = JSON.parse(raw) as AgentDefinition;
      agents.push(agent);
    } catch {
      // Skip corrupted files silently
      continue;
    }
  }

  // Sort by name ascending
  agents.sort((a, b) => a.name.localeCompare(b.name));

  return agents;
}

/**
 * Get a single agent definition by ID.
 */
export function getAgent(id: string): AgentDefinition | undefined {
  ensureDefinitionsDir();
  const filePath = definitionFilePath(id);
  if (!existsSync(filePath)) return undefined;
  try {
    const raw = readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as AgentDefinition;
  } catch {
    return undefined;
  }
}

/**
 * Create or replace an agent definition.
 */
export function createAgent(data: AgentDefinition): AgentDefinition {
  ensureDefinitionsDir();
  writeFileSync(
    definitionFilePath(data.id),
    JSON.stringify(data, null, 2),
    "utf-8",
  );
  return data;
}

/**
 * Update an existing agent definition (partial merge).
 */
export function updateAgent(
  id: string,
  data: Partial<AgentDefinition>,
): AgentDefinition {
  const current = getAgent(id);
  if (!current) {
    throw new Error(`Agent not found: ${id}`);
  }

  const updated: AgentDefinition = {
    ...current,
    ...data,
    id, // id is immutable
  };

  writeFileSync(definitionFilePath(id), JSON.stringify(updated, null, 2), "utf-8");
  return updated;
}

/**
 * Get all enabled agents — used by the scheduler to determine
 * which agents should be evaluated.
 */
export function getEnabledAgents(): AgentDefinition[] {
  return listAgents().filter((a) => a.enabled);
}

// ── Run history (JSONL) ────────────────────────────────────────────

/**
 * Record an agent run in the daily JSONL journal.
 * Run ID is auto-generated. Returns the fully populated AgentRun.
 */
export async function recordRun(
  data: Omit<AgentRun, "id">,
): Promise<AgentRun> {
  ensureRunsDir(data.agentId);

  const run: AgentRun = {
    id: crypto.randomUUID(),
    ...data,
  };

  const filePath = dailyRunsFilePath(data.agentId);
  const line = JSON.stringify(run) + "\n";
  await writeFile(filePath, line, { encoding: "utf8", flag: "a" });

  return run;
}

/**
 * Get recent runs for a specific agent, most recent first.
 * Reads from daily JSONL files and returns results in reverse chronological order.
 */
export async function getAgentRuns(
  agentId: string,
  limit: number = 50,
): Promise<AgentRun[]> {
  const dir = path.join(RUNS_DIR, agentId);
  if (!existsSync(dir)) return [];

  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".jsonl"))
    .sort()
    .reverse(); // newest files first

  const runs: AgentRun[] = [];

  for (const file of files) {
    if (runs.length >= limit) break;
    const filePath = path.join(dir, file);
    try {
      const content = readFileSync(filePath, "utf-8");
      const lines = content.split("\n").filter(Boolean).reverse();
      for (const line of lines) {
        if (runs.length >= limit) break;
        try {
          const parsed = JSON.parse(line) as AgentRun;
          runs.push(parsed);
        } catch {
          // Malformed line — skip
          continue;
        }
      }
    } catch {
      // File read error — skip
      continue;
    }
  }

  return runs;
}

/**
 * Get the most recent runs across all agents.
 */
export async function getRecentRuns(limit: number = 50): Promise<AgentRun[]> {
  if (!existsSync(RUNS_DIR)) return [];
  const agentDirs = readdirSync(RUNS_DIR);
  const allRuns: AgentRun[] = [];

  for (const agentDir of agentDirs) {
    const dir = path.join(RUNS_DIR, agentDir);
    if (!existsSync(dir)) continue;

    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".jsonl"))
      .sort()
      .reverse();

    for (const file of files) {
      if (allRuns.length >= limit * 2) break; // read extra for sorting
      const filePath = path.join(dir, file);
      try {
        const content = readFileSync(filePath, "utf-8");
        const lines = content.split("\n").filter(Boolean).reverse();
        for (const line of lines) {
          if (allRuns.length >= limit * 2) break;
          try {
            const parsed = JSON.parse(line) as AgentRun;
            allRuns.push(parsed);
          } catch {
            continue;
          }
        }
      } catch {
        continue;
      }
    }
  }

  // Sort by startedAt descending, take top N
  allRuns.sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  );

  return allRuns.slice(0, limit);
}
