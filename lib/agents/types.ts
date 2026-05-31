/**
 * Agent Runtime Types
 *
 * Defines the type system for autonomous AI agents.
 * Agents are scheduled (cron or event-driven) and maintain
 * run history for observability.
 *
 * Phase 5b — Life OS Agent Runtime
 */

export type AgentId = string;
export type AgentStatus = "idle" | "running" | "error" | "disabled";

export interface AgentDefinition {
  id: AgentId;
  name: string;
  description: string;
  /** Cron expression for scheduled runs, or null for manual-only */
  schedule: string | null;
  /** Which EventBus events wake this agent (optional) */
  triggers?: string[];
  enabled: boolean;
  status: AgentStatus;
  lastRunAt?: string;
  lastRunSuccess?: boolean;
  runCount: number;
  errorCount: number;
  config?: Record<string, unknown>;
}

export interface AgentRun {
  id: string;
  agentId: AgentId;
  startedAt: string;
  completedAt?: string;
  success: boolean;
  error?: string;
  summary?: string;
  /** Observations written to Hindsight memory during this run */
  observations?: number;
  /** Tokens consumed by this run */
  tokensUsed?: number;
}
