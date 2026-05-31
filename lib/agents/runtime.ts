/**
 * Agent Runtime
 *
 * Core runtime for executing autonomous AI agents.
 * Provides a handler registry, execution lifecycle, and error handling.
 * Called by the BullMQ worker when an agent job is processed.
 *
 * Phase 5b — Life OS Agent Runtime
 */

import { getAgent, updateAgent, recordRun } from "./store";
import type { AgentDefinition, AgentRun } from "./types";

export interface AgentContext {
  agent: AgentDefinition;
  // Extended with Hindsight memory client in Phase 5b+
  hindsight?: any;
  // Logger
  log: (msg: string) => void;
}

export type AgentHandler = (ctx: AgentContext) => Promise<{
  success: boolean;
  summary?: string;
  observations?: number;
  tokensUsed?: number;
  error?: string;
}>;

// ── Handler registry ───────────────────────────────────────────────

const registry = new Map<string, AgentHandler>();

/**
 * Register an agent handler for a given agent ID.
 */
export function registerAgent(agentId: string, handler: AgentHandler): void {
  registry.set(agentId, handler);
}

/**
 * List all agent IDs that have registered handlers.
 */
export function getRegisteredAgents(): string[] {
  return Array.from(registry.keys());
}

// ── Execution ──────────────────────────────────────────────────────

/**
 * Execute an agent by ID.
 * Called by the BullMQ worker when an agent job is processed.
 *
 * Loads the agent definition, looks up the registered handler,
 * creates an execution context, handles errors, and records the run.
 */
export async function executeAgent(agentId: string): Promise<AgentRun> {
  const agent = getAgent(agentId);
  if (!agent || !agent.enabled) {
    throw new Error(`Agent ${agentId} not found or disabled`);
  }

  const handler = registry.get(agentId);
  if (!handler) {
    throw new Error(`No handler registered for agent: ${agentId}`);
  }

  const startTime = new Date().toISOString();

  const ctx: AgentContext = {
    agent,
    log: (msg: string) => console.log(`[Agent:${agent.name}] ${msg}`),
  };

  try {
    ctx.log("Starting run...");
    const result = await handler(ctx);

    const run = await recordRun({
      agentId,
      startedAt: startTime,
      completedAt: new Date().toISOString(),
      success: result.success,
      summary: result.summary,
      observations: result.observations ?? 0,
      tokensUsed: result.tokensUsed ?? 0,
    });

    updateAgent(agentId, {
      status: result.success ? "idle" : "error",
      lastRunAt: startTime,
      lastRunSuccess: result.success,
      errorCount: result.success
        ? agent.errorCount
        : (agent.errorCount || 0) + 1,
    });

    ctx.log(`Run ${result.success ? "succeeded" : "failed"}: ${result.summary ?? ""}`);
    return run;
  } catch (e: any) {
    ctx.log(`Run threw: ${e.message ?? "unknown error"}`);

    const run = await recordRun({
      agentId,
      startedAt: startTime,
      completedAt: new Date().toISOString(),
      success: false,
      error: e.message ?? "unknown error",
    });

    updateAgent(agentId, {
      status: "error",
      lastRunAt: startTime,
      lastRunSuccess: false,
      errorCount: (agent.errorCount || 0) + 1,
    });

    return run;
  }
}
