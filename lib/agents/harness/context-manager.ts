/**
 * Harness context management — token budgets, selective loading, session primer.
 *
 * Memory strategy: Hindsight recall is primary (via lib/agents/memory.ts);
 * data/harness/MEMORY.md is an agent-readable scratchpad fallback.
 */

import { readFile } from "node:fs/promises";
import { createHindsightClient } from "@/lib/ai/hindsight";
import { queryMemory } from "@/lib/agents/memory";
import { readNoteFile } from "@/lib/notes";
import { readGoal } from "@/lib/goals/fs";
import { listTasks } from "@/lib/tasks/fs";
import { readHabit } from "@/lib/habits/fs";
import { readSettings, type AppSettings } from "@/lib/settings/store";
import {
  CONTEXT_BUDGET_PRESETS,
  type ContextBudgetPreset,
} from "./context-budget";
import {
  buildHarnessContext,
  formatContextForPrompt,
  type HarnessContextBuildOpts,
} from "./context";
import { trimHistoryForApi, HARNESS_LIMITS, estimateHistoryChars } from "./limits";
import type { ChatMessage } from "@/lib/ai/deepseek";
import type { ParsedChatCommands } from "./chat-commands";
import { HARNESS_MEMORY_PATH } from "./paths";
import { HARNESS_AGENT_ID } from "./types";

export type { ContextBudgetPreset } from "./context-budget";
export { CONTEXT_BUDGET_PRESETS } from "./context-budget";

const CHARS_PER_TOKEN = 4;

export function getContextBudget(
  settings?: AppSettings,
): (typeof CONTEXT_BUDGET_PRESETS)[ContextBudgetPreset] {
  const preset = settings?.agentContextBudget ?? "balanced";
  return CONTEXT_BUDGET_PRESETS[preset] ?? CONTEXT_BUDGET_PRESETS.balanced;
}

export type ManagedHarnessContext = {
  contextJson: string;
  sessionPrimer: string | null;
  injectedEntities: Record<string, unknown>;
  budget: ContextBudgetPreset;
  estimatedTokens: number;
};

async function readMemoryScratchpad(): Promise<string | null> {
  try {
    const content = await readFile(HARNESS_MEMORY_PATH, "utf8");
    const trimmed = content.trim();
    return trimmed.length > 0 ? trimmed.slice(0, 4000) : null;
  } catch {
    return null;
  }
}

/** Hindsight + journal recall for new sessions or sparse history. */
export async function buildSessionPrimer(
  userQuery: string,
  isNewSession: boolean,
  memoryLimit: number,
): Promise<string | null> {
  if (!isNewSession && userQuery.length > 20) return null;

  const parts: string[] = [];

  const memories = await queryMemory(userQuery || "recent goals habits preferences", {
    agentId: HARNESS_AGENT_ID,
    limit: memoryLimit,
  }).catch(() => []);

  if (memories.length > 0) {
    parts.push(
      "### Recalled memories",
      ...memories.map((m) => `- (${m.type}) ${m.content.slice(0, 280)}`),
    );
  }

  const scratch = await readMemoryScratchpad();
  if (scratch) {
    parts.push("### Agent scratchpad (MEMORY.md)", scratch.slice(0, 2000));
  }

  const client = createHindsightClient();
  if (client && isNewSession) {
    try {
      const reflect = await client.reflect(
        "What should the Life OS assistant remember about this user from recent activity?",
        { budget: "low", context: userQuery.slice(0, 200) },
      );
      if (reflect?.text?.trim()) {
        parts.push("### Weekly synthesis hint", reflect.text.trim().slice(0, 800));
      }
    } catch {
      // reflect optional
    }
  }

  return parts.length > 0 ? parts.join("\n") : null;
}

async function loadReferencedEntities(
  commands: ParsedChatCommands,
): Promise<Record<string, unknown>> {
  const injected: Record<string, unknown> = {};

  for (const ref of commands.references) {
    try {
      switch (ref.type) {
        case "note": {
          const note = await readNoteFile(ref.id);
          if (note) {
            injected[`note:${ref.id}`] = {
              slug: note.slug,
              title: note.title,
              preview: note.content.slice(0, 1200),
            };
          }
          break;
        }
        case "task": {
          const tasks = await listTasks();
          const task = tasks.find((t) => t.id === ref.id);
          if (task) injected[`task:${ref.id}`] = task;
          break;
        }
        case "goal": {
          const goal = await readGoal(ref.id);
          if (goal) injected[`goal:${ref.id}`] = goal;
          break;
        }
        case "habit": {
          const habit = await readHabit(ref.id);
          if (habit) injected[`habit:${ref.id}`] = habit;
          break;
        }
      }
    } catch {
      // skip failed loads
    }
  }

  return injected;
}

function applyTagFilters(
  contextJson: string,
  tags: string[],
): string {
  if (tags.length === 0) return contextJson;
  try {
    const parsed = JSON.parse(contextJson) as Record<string, unknown>;
    parsed.contextFocus = tags;
    if (tags.includes("memory")) {
      parsed.recalledMemories = parsed.recalledMemories ?? [];
    }
    if (tags.includes("habits")) {
      parsed.habits = parsed.habits ?? parsed.habitsSummary;
    }
    return JSON.stringify(parsed, null, 2);
  } catch {
    return contextJson;
  }
}

function truncateToBudget(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars - 40) + "\n… [context truncated for token budget]";
}

/** Build optimized harness context with budgets and lazy entity loading. */
export async function buildManagedHarnessContext(opts: {
  userQuery: string;
  commands: ParsedChatCommands;
  historyLength: number;
  settings?: AppSettings;
}): Promise<ManagedHarnessContext> {
  const settings = opts.settings ?? readSettings();
  const budget = getContextBudget(settings);
  const preset = settings.agentContextBudget ?? "balanced";

  const buildOpts: HarnessContextBuildOpts = {
    noteLimit: budget.noteLimit,
    goalLimit: budget.goalLimit,
    memoryLimit: budget.memoryLimit,
  };

  const isNewSession = opts.historyLength === 0;
  const [snapshot, sessionPrimer, injectedEntities] = await Promise.all([
    buildHarnessContext(opts.userQuery, buildOpts),
    buildSessionPrimer(opts.userQuery, isNewSession, budget.memoryLimit),
    loadReferencedEntities(opts.commands),
  ]);

  let contextJson = formatContextForPrompt(snapshot);
  contextJson = applyTagFilters(contextJson, opts.commands.tags);

  if (Object.keys(injectedEntities).length > 0) {
    const parsed = JSON.parse(contextJson) as Record<string, unknown>;
    parsed.injectedReferences = injectedEntities;
    contextJson = JSON.stringify(parsed, null, 2);
  }

  if (sessionPrimer) {
    const parsed = JSON.parse(contextJson) as Record<string, unknown>;
    parsed.sessionPrimer = sessionPrimer;
    contextJson = JSON.stringify(parsed, null, 2);
  }

  contextJson = truncateToBudget(contextJson, budget.snapshotChars);

  const estimatedTokens = Math.ceil(
    (contextJson.length + (sessionPrimer?.length ?? 0)) / CHARS_PER_TOKEN,
  );

  return {
    contextJson,
    sessionPrimer,
    injectedEntities,
    budget: preset,
    estimatedTokens,
  };
}

/** Trim history to fit preset budget (after summarize-history). */
export function trimHistoryToBudget(
  history: ChatMessage[],
  settings?: AppSettings,
): ChatMessage[] {
  const budget = getContextBudget(settings ?? readSettings());
  const trimmed = trimHistoryForApi(history);
  let chars = estimateHistoryChars(trimmed);
  if (chars <= budget.historyChars) return trimmed;

  const result: ChatMessage[] = [];
  for (let i = trimmed.length - 1; i >= 0; i--) {
    const msg = trimmed[i]!;
    if (
      result.length > 0 &&
      estimateHistoryChars(result) + msg.content.length > budget.historyChars
    ) {
      break;
    }
    result.unshift(msg);
  }
  return result;
}
